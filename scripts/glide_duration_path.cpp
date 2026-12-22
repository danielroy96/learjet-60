// Reconstruct a selected example with exact start and stop events.
#include "glide_duration.cpp"

extern "C" int glide_path(const Air* air, const State* launch, const double* test,
                          int n, const double* elapsed, double scale, double* samples) {
    const double b=test[0], theta=test[1]*pi/180, ratio=test[2];
    const double wait=test[3], duration=test[4];
    State s=*launch;
    const V axis={std::sin(theta),std::cos(theta),0};
    const Field field{air,{b,0,0,0,0,0,0},false};
    int count=0;
    for(int j=0;j<n;++j) {
        const double t=s.t-launch->t;
        const bool active=t>=wait-1e-8 && t<wait+duration-1e-8;
        if (!fly(s,field,axis,active?ratio:0.,elapsed[j]-t,scale)) return -1;
        double* p=samples+4*count++;
        p[0]=s.t-launch->t;
        p[1]=s.p.x;
        p[2]=s.p.y;
        p[3]=s.p.z;
        if (s.p.z==0) return count;
    }
    return -1;
}
