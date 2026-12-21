// Offline flight-to-ground calculation, compiled by drift.py.
// Units are SI. Coordinates are east, north, up relative to the NTSB site.
// The solver never receives a recovery point. All scoring is done afterwards.
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <limits>
#include <vector>

struct V {
    double x,y,z;
    V operator+(V b) const {return {x+b.x,y+b.y,z+b.z};}
    V operator-(V b) const {return {x-b.x,y-b.y,z-b.z};}
    V operator*(double a) const {return {x*a,y*a,z*a};}
    double norm() const {return std::sqrt(x*x+y*y+z*z);}
};
struct Air {
    float e,n,w,rho;
    Air mix(Air b, float t) const {
        return {e+(b.e-e)*t,n+(b.n-n)*t,w+(b.w-w)*t,rho+(b.rho-rho)*t};
    }
};
struct State {double t; V p,v;};
struct Condition {double beta, fixedHour, east, north, up, glideEast, glideNorth;};
constexpr int NX=44,NY=36,NZ=141,HOUR=NX*NY*NZ;
static_assert(sizeof(Air)==4*sizeof(float));
static_assert(sizeof(State)==7*sizeof(double));
static_assert(sizeof(Condition)==7*sizeof(double));

struct Field {
    const Air* grid;
    Condition test;
    bool sustainedGlide;
    Air at(V p,double t) const {
        double x=p.x/3000+30, y=p.y/3000+16, z=std::max(0.,p.z/100);
        double h=(test.fixedHour>0?test.fixedHour:t/3600)-17;
        if(x<0 || y<0 || x>NX-1 || y>NY-1 || z>NZ-1 || h<0 || h>2)
            return {0,0,0,-1};
        int i=std::min(NX-2,int(x)),j=std::min(NY-2,int(y)),k=std::min(NZ-2,int(z)),l=std::min(1,int(h));
        float fx=x-i,fy=y-j,fz=z-k,ft=h-l;
        auto vertical=[&](int n){return grid[n].mix(grid[n+1],fz);};
        auto row=[&](int n){return vertical(n).mix(vertical(n+NZ),fx);};
        auto slice=[&](int n){return row(n).mix(row(n+NX*NZ),fy);};
        int start=l*HOUR+(j*NX+i)*NZ+k;
        auto a=slice(start);
        if(ft>0) a=a.mix(slice(start+HOUR),ft);
        return a;
    }
};
// RK4 for position and velocity with locally frozen density and winds, sampled
// at estimated step midpoint. Step size follows the fastest drag time scale.
static State fall(State s,const Field &field,double accuracy,State* path,int capacity,int &count) {
    constexpr V g={0,0,-9.80665};
    const auto &c=field.test;
    const double b=c.beta;
    const double cap=std::min(1.25,.52*std::sqrt(2*b/1.25/9.80665))*accuracy;
    const double start=s.t;
    const double ratio2=c.glideEast*c.glideEast+c.glideNorth*c.glideNorth;
    double next=0, dragStep=accuracy*.9*b/(1.25*(s.v.norm()+18));
    auto record=[&](){
        if(path && count<capacity) path[count++]=s;
    };
    record();
    // Resolve the large initial deceleration, particularly for sheet fragments.
    // This changes path sampling only. The broad sweep does not record paths.
    next=.005;
    while(s.p.z>0 && s.t<start+4400){
        double dt=std::min(cap,dragStep);
        if(path) dt=std::min(dt,start+next-s.t);
        auto a=field.at(s.p+s.v*(dt*.5),s.t+dt*.5);
        if(a.rho<0)break;
        V wind={a.e+c.east,a.n+c.north,a.w+c.up};
        dragStep=accuracy*.9*b/(a.rho*std::max(1.,(s.v-wind).norm()));
        auto accel=[&](V v){
            V rel=v-wind;
            double speed=rel.norm();
            double magnitude=a.rho*speed/(2*b);
            if(c.glideEast==0 && c.glideNorth==0) return g-rel*magnitude;
            if(field.sustainedGlide) {
                // Rotate the projection of relative velocity by 90 degrees
                // in a fixed vertical plane. Its normalised length sets L/D.
                // This is a passive, fixed-azimuth sensitivity test. The
                // cross-plane velocity is damped only by drag.
                double along=rel.x*c.glideEast+rel.y*c.glideNorth;
                double scale=std::sqrt(rel.z*rel.z+along*along/ratio2);
                V side={-rel.z*c.glideEast,-rel.z*c.glideNorth,along};
                if(scale<1e-8) return g-rel*magnitude;
                return g+(side*(speed/scale)-rel)*magnitude;
            }
            // A sensitivity test only. Add a force perpendicular to relative
            // motion. Its lift/drag ratio never exceeds the input vector norm.
            double along=(rel.x*c.glideEast+rel.y*c.glideNorth)/(speed*speed+1.e-14);
            V side=V{c.glideEast,c.glideNorth,0}-rel*along;
            return g+(side*speed-rel)*magnitude;
        };
        V v1=s.v, a1=accel(v1);
        V v2=v1+a1*(.5*dt),a2=accel(v2);
        V v3=v1+a2*(.5*dt),a3=accel(v3);
        V v4=v1+a3*dt,a4=accel(v4);
        V dp=(v1+(v2+v3)*2+v4)*(dt/6);
        V dv=(a1+(a2+a3)*2+a4)*(dt/6);
        if(s.p.z+dp.z<=0){
            double f=-s.p.z/dp.z;
            s.p=s.p+dp*f; s.p.z=0;
            s.v=s.v+dv*f; s.t+=dt*f;
            record();
            return s;
        }
        s.p=s.p+dp; s.v=s.v+dv; s.t+=dt;
        if(path && s.t>=start+next-1e-8){
            record();
            next+=next<.0999?.005:next<.4999?.025:next<1.9999?.05:
                  next<14.9999?.5:next<119.9999?3:8;
        }
    }
    s.p.x=s.p.y=s.t=std::numeric_limits<double>::quiet_NaN();
    return s;
}
extern "C" void sweep(const Air* air, const State* launch, const Condition* cases, int n,
                   double accuracy, double* out, int glide) {
    for(int i=0;i<n;i++){
        int count=0;
        auto q=fall(launch[i],Field{air,cases[i],glide!=0},accuracy,nullptr,0,count);
        out[3*i]=q.p.x;out[3*i+1]=q.p.y;out[3*i+2]=q.t;
    }
}
extern "C" int trace(const Air* air, const State* launch,const Condition* test,
                  double accuracy, State* out,int cap,int glide) {
    int count=0;
    auto q=fall(*launch,Field{air,*test,glide!=0},accuracy,out,cap,count);
    return q.p.z==0?count:-1;
}
