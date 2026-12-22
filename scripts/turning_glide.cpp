// ENU point mass. The lift plane follows the velocity relative to the
// changing local air. No target, compass heading or turn rate is supplied.
#include "glide_duration.cpp"

namespace {
struct Test {
    double rest, beta, ratio, tilt, delay, duration;
};
struct Result {
    double east,north,time,duration,height,horizontal,minHorizontal;
};
static_assert(sizeof(Test)==6*sizeof(double));
static_assert(sizeof(Result)==7*sizeof(double));

bool turn(State& s, const Field& field, const Test& p, double scale, Result& z){
    const double until=std::min(s.t+p.duration,limit);
    const double tilt=p.tilt*pi/180, c=p.ratio*std::cos(tilt), r=p.ratio*std::sin(tilt);
    const double cap=scale*std::min(1.,.5*std::sqrt(2*p.beta/(1.25*G)));
    const auto first=field.at(s.p,s.t);
    z.horizontal=z.minHorizontal=std::hypot(s.v.x-first.e,s.v.y-first.n);
    while(s.p.z>0 && s.t<until){
        const auto a=field.at(s.p,s.t);
        if(a.rho<=0)return false;
        const V u=s.v-V{a.e,a.n,a.w};
        const double h=std::hypot(u.x,u.y),speed=u.norm();
        z.minHorizontal=std::min(h,z.minHorizontal);
        // Near vertical the glide plane is ill-defined. Never assign an
        // arbitrary compass direction to make the integration continue.
        if(h<.25)return false;
        const double k=a.rho*speed/(2*p.beta);
        const double dt=std::min({cap,until-s.t,scale*.5/(k*(1+p.ratio)),
                                  scale*.35*h/(k*speed*p.ratio)});
        auto air=field.at(s.p+s.v*(.5*dt),s.t+.5*dt);
        if(air.rho<=0)return false;
        const V wind={air.e,air.n,air.w};
        auto force=[&](V vel){
            const V v=vel-wind;
            const double w=v.norm(),vh=std::hypot(v.x,v.y);
            const V right={v.y/vh,-v.x/vh,0};
            // In-plane normal multiplied by airspeed.
            const V up={-v.z*v.x/vh,-v.z*v.y/vh,vh};
            return gravity+(up*c+right*(r*w)-v)*(air.rho*w/(2*p.beta));
        };
        const V v1=s.v,a1=force(v1),v2=v1+a1*(dt/2),a2=force(v2),
                v3=v1+a2*(dt/2),a3=force(v3),v4=v1+a3*dt,a4=force(v4);
        const V dp=(v1+(v2+v3)*2+v4)*(dt/6);
        const V dv=(a1+(a2+a3)*2+a4)*(dt/6);
        const double f=s.p.z+dp.z<=0 ? -s.p.z/dp.z : 1.;
        s.p=s.p+dp*f;
        s.v=s.v+dv*f;
        s.t+=dt*f;
        if(f<1){s.p.z=0;break;}
    }
    return true;
}
}

extern "C" void turning_glide(const Air* grid, const State* start, const Test* tests, int n,
                             double scale, Result* out){
    for(int i=0;i<n;++i){
        const auto& p=tests[i];
        const Field air{grid,{p.rest,0,0,0,0,0,0},false};
        State s=*start;
        Result z={};
        out[i].time=-1;
        const bool hasLift=p.ratio>0 && p.duration>0;
        if(hasLift){
            if(!fly(s,air,{1,0,0},0,p.delay,scale)) continue;
            if(s.p.z<=0)continue;
            const double on=s.t;
            if(!turn(s,air,p,scale,z))continue;
            z.duration=s.t-on;
        }
        z.height=s.p.z;
        if(s.p.z>0){
            int count=0;
            s=fall(s,air,scale,nullptr,0,count);
        }
        if(!(s.p.z==0 && s.t<=limit))continue;
        z.east=s.p.x;
        z.north=s.p.y;
        z.time=s.t;
        out[i]=z;
    }
}
