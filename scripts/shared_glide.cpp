// Finite glides with the landing point's response to wind at each height.
// Same lift, drag and field as glide_duration.cpp. No recovery points enter here.
#include "glide_duration.cpp"

// One launch and one row per trial: [beta, bearing deg, L/D, wait s, glide s].
// Output: east, north, landing time, seconds of lift, then one response per node
// in m per m/s of horizontal wind. A wind change reaches the piece through drag.
extern "C" void glide_response(const Air* air, const State* launch, const double* tests, int n,
                               double up, const double* nodes, int count, double scale, double* out) {
    const int width=4+count;
    for (int i=0;i<n;++i) {
        double* z=out+width*i;
        std::fill(z,z+width,std::numeric_limits<double>::quiet_NaN());
        const double* q=tests+5*i;
        const double b=q[0], theta=q[1]*pi/180, begin=launch[i].t+q[3], finish=begin+q[4];
        const V h={std::sin(theta),std::cos(theta),0};
        const Field field{air,{b,0,0,0,0,0,0},false};
        const double cap=scale*std::min(1.25,.52*std::sqrt(2*b/1.25/G));
        State s=launch[i];
        double drag=scale*.9*b/(1.25*(s.v.norm()+18)), held=0;
        std::vector<double> dv(count,0.), dx(count,0.);
        bool landed=false;
        while (s.t<limit) {
            double dt=std::min(cap,drag);
            if (s.t<begin-1e-9) dt=std::min(dt,begin-s.t);
            else if (s.t<finish-1e-9) dt=std::min(dt,finish-s.t);
            const bool lifting=q[2]>0 && s.t>=begin-1e-9 && s.t<finish-1e-9;
            const double ratio=lifting?q[2]:0, middle=std::max(0.,s.p.z+s.v.z*dt/2);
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
            if (lifting) held+=dt*part;
            s.p=s.p+dp*part; s.v=s.v+change*part; s.t+=dt*part;
            if (part<1) {landed=true;break;}
        }
        if (!landed) continue;
        z[0]=s.p.x;z[1]=s.p.y;z[2]=s.t;z[3]=held;
        std::copy(dx.begin(),dx.end(),z+4);
    }
}
