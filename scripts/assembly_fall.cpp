// Propagate a freely rotating assembly through the same four-dimensional
// atmospheric field used for the independent falling sections. SI, ENU.
#include "drift.cpp"
#include "section_fall.cpp"

static_assert(sizeof(Body)==20*sizeof(double));

namespace {
double stage(const Field &field,const Body &body,double t,const double *y,double *d){
    const Air a=field.at({y[0],y[1],y[2]},t);
    if(!(a.rho>0)) return NAN;
    double relative[13];
    std::copy(y,y+13,relative);
    relative[3]-=a.e;
    relative[4]-=a.n;
    relative[5]-=a.w;
    const double alpha=slope(body,relative,d,a.rho);
    std::copy(y+3,y+6,d);
    return alpha;
}

// State and integrated air-relative displacement. Position and velocity in
// ground axes, unit quaternion, spin in local axes. The final three columns
// are the time integral of the air-relative velocity since the first row.
void advance(const Air *weather,const Body &body,const double *start,double release,
             const double *epochs,int times,double fine,double *out){
    const Field field{weather,{1.,0,0,0,0,0,0},false};
    double y[13],t=release,disp[3]={};
    std::copy(start,start+13,y);
    for(int j=0;j<times;++j){
        const double stop=release+epochs[j];
        while(t<stop){
            V p{y[0],y[1],y[2]},w{y[10],y[11],y[12]};
            if(!(p.z>0)) return;
            auto air=field.at(p,t);
            if(!(air.rho>0 && w.norm()<1e5)) {out[0]=INFINITY;return;}
            const V u{y[3]-air.e,y[4]-air.n,y[5]-air.w};
            const double dt=std::min(stop-t,fine*std::min({.004,.08/(w.norm()+1),.12*std::min(body.c,body.b)/(u.norm()+1)}));
            double a[13],b[13],c[13],d[13],z[13];
            if(!std::isfinite(stage(field,body,t,y,a))) {out[0]=INFINITY;return;}
            for (int i=0;i<13;++i) z[i]=y[i]+.5*dt*a[i];
            if(!std::isfinite(stage(field,body,t+.5*dt,z,b))) {out[0]=INFINITY;return;}
            for (int i=0;i<13;++i) z[i]=y[i]+.5*dt*b[i];
            if(!std::isfinite(stage(field,body,t+.5*dt,z,c))) {out[0]=INFINITY;return;}
            const Air mid=field.at({z[0],z[1],z[2]},t+.5*dt);
            for (int i=0;i<13;++i) z[i]=y[i]+dt*c[i];
            if(!std::isfinite(stage(field,body,t+dt,z,d))) {out[0]=INFINITY;return;}
            for(int i=0;i<3;++i) disp[i]+=dt*((a[i]+2*b[i]+2*c[i]+d[i])/6-(i==0?mid.e:i==1?mid.n:mid.w));
            for(int i=0;i<13;++i) y[i]+=dt*(a[i]+2*b[i]+2*c[i]+d[i])/6;
            double norm=std::sqrt(y[6]*y[6]+y[7]*y[7]+y[8]*y[8]+y[9]*y[9]);
            for(int i=6;i<10;++i)y[i]/=norm;
            t+=dt;
        }
        if(!(y[2]>0))return;
        std::copy(y,y+13,out+16*j);
        std::copy(disp,disp+3,out+16*j+13);
    }
}
}

extern "C" void free_flight(const Air *weather,const Body *bodies,const double *initial,
    int n,double launch,const double *times,int nt,double scale,int threads,double *out){
    std::fill(out,out+16L*n*nt,NAN);
    std::vector<std::thread> pool;
    for(int i=0;i<threads;++i)pool.emplace_back([=]{
        for(int k=i;k<n;k+=threads)
            advance(weather,bodies[k],initial+13*k,launch,times,nt,scale,out+16L*k*nt);
    });
    for(auto &job:pool)job.join();
}

// Child drag-only falls beginning at a specified position, time and
// velocity. A parent position may have several possible end treatments.
extern "C" void descendants(const Air *weather,const State *starts,int n,const double *beta,
     int options,double scale,int threads,double *out){
    std::vector<std::thread> pool;
    for(int i=0;i<threads;++i)pool.emplace_back([=]{
        for(int k=i;k<n;k+=threads){
            for(int a=0;a<options;++a){
                int count=0;
                const int ix=k*options+a;
                const Field field{weather,{beta[ix],0,0,0,0,0,0},false};
                const auto s=fall(starts[k],field,scale,nullptr,0,count);
                out[3*ix]=s.p.x;
                out[3*ix+1]=s.p.y;
                out[3*ix+2]=s.t;
            }
        }
    });
    for(auto &job:pool)job.join();
}
