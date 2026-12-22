// Finite periods of directional lift. Reuse the field interpolation, state
// conventions and drag-only solver used for replay. No targets enter here.
#include "drift.cpp"

namespace {
constexpr double G=9.80665;
constexpr V gravity={0,0,-G};
constexpr double limit=19*3600;
constexpr double pi=3.14159265358979323846;

// Same RK4 force law as drift.cpp, with exact transitions at arbitrary times.
// Fixed bearing h defines one vertical plane in which the lift acts.
bool fly(State& s, const Field& field, V h, double ratio, double duration, double scale) {
    const double beta=field.test.beta;
    const double stop=std::min(s.t+duration, limit);
    const double cap=scale*std::min(1.25,.52*std::sqrt(2*beta/1.25/G));
    double dragStep=scale*.9*beta/(1.25*(s.v.norm()+18));
    while (s.p.z>0 && s.t<stop) {
        const double dt=std::min({cap,dragStep,stop-s.t});
        const Air air=field.at(s.p+s.v*(.5*dt),s.t+.5*dt);
        if (air.rho<=0) return false;
        const V wind={air.e,air.n,air.w};
        dragStep=scale*.9*beta/(air.rho*std::max(1.,(s.v-wind).norm()));
        auto accel=[&](V v){
            const V u=v-wind;
            const double speed=u.norm();
            const double rate=air.rho*speed/(2*beta);
            if (ratio==0) return gravity-u*rate;
            const double along=u.x*h.x+u.y*h.y;
            const double planar=std::sqrt(u.z*u.z+along*along);
            if (planar<1.e-8) return gravity-u*rate;
            const V normal={-u.z*h.x,-u.z*h.y,along};
            return gravity+(normal*(ratio*speed/planar)-u)*rate;
        };
        const V v1=s.v, a1=accel(v1);
        const V v2=v1+a1*(dt/2), a2=accel(v2);
        const V v3=v1+a2*(dt/2), a3=accel(v3);
        const V v4=v1+a3*dt, a4=accel(v4);
        const V dp=(v1+(v2+v3)*2+v4)*(dt/6);
        const V dv=(a1+(a2+a3)*2+a4)*(dt/6);
        if (s.p.z+dp.z<=0) {
            const double fraction=-s.p.z/dp.z;
            s.p=s.p+dp*fraction;
            s.p.z=0;
            s.v=s.v+dv*fraction;
            s.t+=dt*fraction;
            return true;
        }
        s.p=s.p+dp;
        s.v=s.v+dv;
        s.t+=dt;
    }
    return true;
}
}

// One launch and any number of [beta, bearing, L/D, wait, requested glide]
// rows. Output east, north, time of first contact, actual seconds of lift,
// and height at the moment lift ceased. A negative status gives no endpoint.
extern "C" void finite_glide(const Air* air, const State* launch, const double* tests,
                             int n, double scale, double* out) {
    for (int i=0;i<n;++i) {
        auto z=out+5*i;
        std::fill(z,z+5,std::numeric_limits<double>::quiet_NaN());
        const double* test=tests+5*i;
        const double b=test[0], theta=test[1]*pi/180, ratio=test[2];
        const double wait=test[3], glide=test[4];
        State s=*launch;
        const V axis={std::sin(theta),std::cos(theta),0};
        const Field field{air,{b,0,0,0,0,0,0},false};
        double held=0, height=s.p.z;
        if (ratio>0 && glide>0) {
            if (!fly(s,field,axis,0,wait,scale)) continue;
            const double onset=s.t;
            if (!fly(s,field,axis,ratio,glide,scale)) continue;
            held=s.t-onset;
            height=s.p.z;
        }
        if (s.p.z>0) {
            int count=0;
            s=fall(s,field,scale,nullptr,0,count);
        }
        if (!(s.p.z==0 && s.t<=limit)) continue;
        z[0]=s.p.x;z[1]=s.p.y;z[2]=s.t;z[3]=held;z[4]=height;
    }
}
