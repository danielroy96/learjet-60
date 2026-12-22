// Two effective drag areas on one fragment. Only the middle segment makes
// lift. The solver has no target coordinates. Time and velocity are continuous.
#include "glide_duration.cpp"

// Tests are [beta outside the glide, beta under lift, true bearing, L/D,
// wait, lift duration]. Return [east, north, touch, actual seconds of lift,
// height where lift stopped]. NaN marks inability to reach ground on this grid.
extern "C" void plate_paths(const Air* weather, const State* start, const double* tests,
                            int n, double scale, double* out) {
    for (int i=0;i<n;++i) {
        const double* p=tests+i*6;
        double* z=out+i*5;
        std::fill(z,z+5,std::numeric_limits<double>::quiet_NaN());
        const Field tumble{weather,{p[0],0,0,0,0,0,0},false};
        const Field glide{weather,{p[1],0,0,0,0,0,0},true};
        const double az=p[2]*pi/180;
        const V axis{std::sin(az),std::cos(az),0};
        State s=*start;
        double held=0;
        if(p[3]>0 && p[5]>0) {
            if(!fly(s,tumble,axis,0,p[4],scale)) continue;
            const double onset=s.t;
            if(!fly(s,glide,axis,p[3],p[5],scale)) continue;
            held=s.t-onset;
        }
        const double h=s.p.z;
        if(s.p.z>0) {
            int count=0;
            s=fall(s,tumble,scale,nullptr,0,count);
        }
        if(!(s.p.z==0 && s.t<=limit)) continue;
        z[0]=s.p.x;
        z[1]=s.p.y;
        z[2]=s.t;
        z[3]=held;
        z[4]=h;
    }
}
