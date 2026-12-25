// Glides whose lift and drag both change in steps. The same force law, field, step rule and wind
// response as follow() in shared_glide.cpp, with one more input: beta for each part of the glide.
// Before and after the glide the piece has no lift and keeps the beta in its row.
#include "glide_duration.cpp"

// One launch and one row per trial: [beta, bearing deg, unused, wait s, glide s].
// ends: when each part stops, in s after the glide begins. The last part runs on.
// Output: east, north, landing time, seconds of glide, then one response per node in m per m/s of wind.
extern "C" void stall_response(const Air* air, const State* launch, const double* tests, const double* ends, const double* lifts,
                               const double* betas, int parts, int n, double up, const double* nodes, int count, double scale, double* out) {
    const int width=4+count;
    for (int i=0;i<n;++i) {
        double* z=out+width*i;
        std::fill(z,z+width,std::numeric_limits<double>::quiet_NaN());
        const double* q=tests+5*i;
        const double theta=q[1]*pi/180, begin=launch[i].t+q[3], finish=begin+q[4];
        const V h={std::sin(theta),std::cos(theta),0};
        const Field field{air,{q[0],0,0,0,0,0,0},false};
        auto longest=[&](double b){return scale*std::min(1.25,.52*std::sqrt(2*b/1.25/G));};
        State s=launch[i];
        double b=q[0], cap=longest(b), drag=scale*.9*b/(1.25*(s.v.norm()+18)), held=0;
        std::vector<double> dv(count,0.), dx(count,0.);
        bool landed=false;
        int k_now=0;
        while (s.t<limit) {
            const bool gliding=s.t>=begin-1e-9 && s.t<finish-1e-9;
            if (gliding) while (k_now<parts-1 && s.t>=begin+ends[i*parts+k_now]-1e-9) ++k_now;
            const double now=gliding?betas[i*parts+k_now]:q[0];
            if (now!=b) {drag*=now/b; b=now; cap=longest(b);}   // a draggier part needs a shorter step at once
            double dt=std::min(cap,drag);
            if (s.t<begin-1e-9) dt=std::min(dt,begin-s.t);
            else if (s.t<finish-1e-9) dt=std::min(dt,finish-s.t);
            if (gliding && k_now<parts-1) dt=std::min(dt,begin+ends[i*parts+k_now]-s.t);
            const double ratio=gliding?lifts[i*parts+k_now]:0, middle=std::max(0.,s.p.z+s.v.z*dt/2);
            const Air a=field.at(s.p+s.v*(.5*dt),s.t+.5*dt);
            if (a.rho<=0) break;
            const V wind={a.e,a.n,a.w+up};
            const double speed0=(s.v-wind).norm();
            drag=scale*.9*b/(a.rho*std::max(1.,speed0));
            auto accel=[&](V v){
                const V u=v-wind;
                const double speed=u.norm(), rate=a.rho*speed/(2*b);
                if (ratio==0) return gravity-u*rate;
                const double along=u.x*h.x+u.y*h.y, planar=std::sqrt(u.z*u.z+along*along);
                if (planar<1e-8) return gravity-u*rate;
                const V normal={-u.z*h.x,-u.z*h.y,along};
                return gravity+(normal*(ratio*speed/planar)-u)*rate;
            };
            const V v1=s.v,a1=accel(v1),v2=v1+a1*(dt/2),a2=accel(v2),v3=v1+a2*(dt/2),a3=accel(v3),v4=v1+a3*dt,a4=accel(v4);
            const V dp=(v1+(v2+v3)*2+v4)*(dt/6), change=(a1+(a2+a3)*2+a4)*(dt/6);
            const double part=s.p.z+dp.z<=0?-s.p.z/dp.z:1;
            const double keep=std::exp(-a.rho*speed0/(2*b)*dt*part);
            for (int k=0;k<count;++k) {
                double hat=0;
                if (k>0 && middle>=nodes[k-1] && middle<nodes[k]) hat=(middle-nodes[k-1])/(nodes[k]-nodes[k-1]);
                else if (k<count-1 && middle>=nodes[k] && middle<nodes[k+1]) hat=(nodes[k+1]-middle)/(nodes[k+1]-nodes[k]);
                else if (k==count-1 && middle>=nodes[k]) hat=1;
                const double next=hat+(dv[k]-hat)*keep;
                dx[k]+=dt*part*.5*(dv[k]+next);
                dv[k]=next;
            }
            if (gliding) held+=dt*part;
            s.p=s.p+dp*part; s.v=s.v+change*part; s.t+=dt*part;
            if (part<1) {landed=true;break;}
        }
        if (!landed) continue;
        z[0]=s.p.x;z[1]=s.p.y;z[2]=s.t;z[3]=held;
        std::copy(dx.begin(),dx.end(),z+4);
    }
}
