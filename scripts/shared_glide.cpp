// Finite glides with the landing point's response to wind at each height.
// Same lift, drag and field as glide_duration.cpp. No recovery points enter here.
#include "glide_duration.cpp"

// One launch and one row per trial: [beta, bearing deg, L/D, wait s, glide s].
// Output: east, north, landing time, seconds of lift, then one response per node
// in m per m/s of horizontal wind. A wind change reaches the piece through drag.
// With tilts, lift follows the airflow instead of a fixed bearing and leans right by that angle,
// as in turning_glide.cpp, so the piece turns. A piece falling almost straight down has no heading of its own.
// It keeps its last one, or the given bearing at first. "turned" receives the total change of heading.
// With parts, L/D changes in steps: ends holds when each part stops, in s after the glide begins, and lifts its L/D.
// The last part runs on. A part may have no lift. "Seconds of lift" then counts the whole glide.
static const double slow=2; // m/s of horizontal airspeed
static void follow(const Air* air, const State* launch, const double* tests, int n, double up, const double* nodes,
                   int count, double scale, double* out, const double* tilts, double* turned,
                   const double* ends=nullptr, const double* lifts=nullptr, int parts=0) {
    const int width=4+count;
    for (int i=0;i<n;++i) {
        double* z=out+width*i;
        std::fill(z,z+width,std::numeric_limits<double>::quiet_NaN());
        const double* q=tests+5*i;
        const double b=q[0], theta=q[1]*pi/180, begin=launch[i].t+q[3], finish=begin+q[4];
        const V h={std::sin(theta),std::cos(theta),0};
        V ahead=h;
        const double lean=tilts?std::sin(tilts[i]*pi/180):0, level=tilts?std::cos(tilts[i]*pi/180):1;
        double turn=0;
        int now_in=0;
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
            if (parts && lifting) {
                while (now_in<parts-1 && s.t>=begin+ends[i*parts+now_in]-1e-9) ++now_in;
                if (now_in<parts-1) dt=std::min(dt,begin+ends[i*parts+now_in]-s.t);
            }
            const double ratio=!lifting?0:parts?lifts[i*parts+now_in]:q[2], middle=std::max(0.,s.p.z+s.v.z*dt/2);
            const Air a=field.at(s.p+s.v*(.5*dt),s.t+.5*dt);
            if (a.rho<=0) break;
            const V wind={a.e,a.n,a.w+up};
            const double speed0=(s.v-wind).norm();
            drag=scale*.9*b/(a.rho*std::max(1.,speed0));
            auto accel=[&](V v){
                const V u=v-wind;
                const double speed=u.norm(), rate=a.rho*speed/(2*b);
                if (ratio==0) return gravity-u*rate;
                if (tilts) {
                    const double across=std::sqrt(u.x*u.x+u.y*u.y);
                    const V to=across<slow?ahead:V{u.x/across,u.y/across,0}, right={to.y,-to.x,0};
                    const double onward=u.x*to.x+u.y*to.y, plane=std::sqrt(u.z*u.z+onward*onward);
                    if (plane<1e-8) return gravity-u*rate;
                    const V raise={-u.z*to.x/plane,-u.z*to.y/plane,onward/plane};
                    return gravity+((raise*level+right*lean)*(ratio*speed)-u)*rate;
                }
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
            if (lifting) {
                held+=dt*part;
                const V w=s.v+change*part-wind;
                const double across=std::sqrt(w.x*w.x+w.y*w.y);
                if (tilts && across>=slow) {
                    const V now={w.x/across,w.y/across,0};
                    turn+=std::atan2(now.x*ahead.y-now.y*ahead.x,now.x*ahead.x+now.y*ahead.y)*180/pi;
                    ahead=now;
                }
            }
            s.p=s.p+dp*part; s.v=s.v+change*part; s.t+=dt*part;
            if (part<1) {landed=true;break;}
        }
        if (!landed) continue;
        z[0]=s.p.x;z[1]=s.p.y;z[2]=s.t;z[3]=held;
        std::copy(dx.begin(),dx.end(),z+4);
        if (turned) turned[i]=turn;
    }
}

extern "C" void glide_response(const Air* air, const State* launch, const double* tests, int n,
                               double up, const double* nodes, int count, double scale, double* out) {
    follow(air,launch,tests,n,up,nodes,count,scale,out,nullptr,nullptr);
}
extern "C" void turning_response(const Air* air, const State* launch, const double* tests, const double* tilts, int n,
                                 double up, const double* nodes, int count, double scale, double* out, double* turned) {
    follow(air,launch,tests,n,up,nodes,count,scale,out,tilts,turned);
}
extern "C" void changing_response(const Air* air, const State* launch, const double* tests, const double* ends, const double* lifts,
                                  int parts, int n, double up, const double* nodes, int count, double scale, double* out) {
    follow(air,launch,tests,n,up,nodes,count,scale,out,nullptr,nullptr,ends,lifts,parts);
}
extern "C" void both_response(const Air* air, const State* launch, const double* tests, const double* tilts, const double* ends,
                              const double* lifts, int parts, int n, double up, const double* nodes, int count, double scale,
                              double* out, double* turned) {
    follow(air,launch,tests,n,up,nodes,count,scale,out,tilts,turned,ends,lifts,parts);
}
