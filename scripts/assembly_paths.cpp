// A prescribed parent flight, then two independent drag-only flights.
// There are no target coordinates in the integrator.
#include "glide_duration.cpp"

extern "C" void assembly_paths(const Air *air,const State *initial,const double *data,
                               int n,double scale,double *out){
    for(int i=0;i<n;++i){
        const double *p=data+8*i;
        double *w=out+14*i;
        std::fill(w,w+14,NAN);
        const double sigma=p[0],bearing=p[1]*pi/180,delay=p[2],duration=p[3],cl=p[4],cd=p[5];
        const V axis={std::sin(bearing),std::cos(bearing),0};
        const Field tumble{air,{sigma/(.75*4/pi/pi),0,0,0,0,0,0},false};
        const Field glide{air,{sigma/cd,0,0,0,0,0,0},true};
        State split=initial[i];
        if(!fly(split,tumble,axis,0,delay,scale)||split.p.z<=0)continue;
        if(!fly(split,glide,axis,cl/cd,duration,scale)||split.p.z<=0)continue;
        const Air a=glide.at(split.p,split.t);
        if(a.rho<=0)continue;
        const V u=split.v-V{a.e,a.n,a.w};
        w[0]=split.t;w[1]=split.p.x;w[2]=split.p.y;w[3]=split.p.z;
        w[4]=split.v.x;w[5]=split.v.y;w[6]=split.v.z;
        w[7]=.5*a.rho*u.norm()*u.norm();
        for(int j=0;j<2;++j){
            int count=0;
            const Field child{air,{p[6+j],0,0,0,0,0,0},false};
            State land=fall(split,child,scale,nullptr,0,count);
            w[8+3*j]=land.p.x;w[9+3*j]=land.p.y;w[10+3*j]=land.t;
        }
    }
}
