// Speed-sensitive comparison for changing_drag.py. The weather lookup and
// state conventions come from the replay solver. Here the full weather field
// and drag are recomputed at every RK4 stage, also for the control run.
#include "drift.cpp"

namespace {
constexpr double G = 9.80665;
constexpr V gravity = {0, 0, -G};

// FAA Flight Safety Analysis Handbook, tables 6-3 and 6-4. The input beta is
// defined at the low-speed coefficient, held fixed below the tabulated range.
// The caller rejects a flight reaching beyond the last Mach used here.
double ratio(int law, double mach) {
    if (law == 0 || mach <= .3) return 1;
    constexpr double cd[][4] = {{.75, .78, .92, 1.05}, {.95, .99, 1.17, 1.33}};
    constexpr double m[] = {.3, .8, 1., 1.4};
    const double* c = cd[law-1];
    int i = mach < .8 ? 0 : (mach < 1 ? 1 : 2);
    const double f = (std::min(mach, 1.4)-m[i])/(m[i+1]-m[i]);
    return (c[i]+(c[i+1]-c[i])*f)/c[0];
}

struct Step {
    V velocity, acceleration;
    double rate;
};

State advance(State s, Step k, double dt) {
    return {s.t+dt, s.p+k.velocity*dt, s.v+k.acceleration*dt};
}

bool integrate(const Field& air, const Field& temperature, State s, double beta,
               int law, double scale, double* out) {
    const double cap = scale*std::min(.9, .45*std::sqrt(2*beta/1.25/G));
    bool valid = true;
    double peak = 0;
    auto derivative = [&](State q) -> Step {
        const auto weather = air.at(q.p, q.t);
        const auto kelvin = temperature.at(q.p, q.t).e;
        if (weather.rho <= 0 || kelvin < 180) {
            valid = false;
            return {q.v, gravity, 0};
        }
        const V rel = q.v-V{weather.e, weather.n, weather.w};
        const double speed = rel.norm();
        const double mach = speed/std::sqrt(1.4*287.05*kelvin);
        peak = std::max(peak, mach);
        const double rate = weather.rho*speed*ratio(law, mach)/(2*beta);
        return {q.v, gravity-rel*rate, rate};
    };
    while (s.p.z > 0 && s.t < 68400) {
        const auto a = derivative(s);
        const double dt = std::min(cap, .35*scale/std::max(a.rate, 1.e-6));
        const auto b = derivative(advance(s, a, dt/2));
        const auto c = derivative(advance(s, b, dt/2));
        const auto d = derivative(advance(s, c, dt));
        if (!valid || peak > 1.4) return false;
        const V dp = (a.velocity+(b.velocity+c.velocity)*2+d.velocity)*(dt/6);
        const V dv = (a.acceleration+(b.acceleration+c.acceleration)*2+d.acceleration)*(dt/6);
        if (s.p.z+dp.z <= 0) {
            const double fraction = -s.p.z/dp.z;
            out[0] = s.p.x+dp.x*fraction;
            out[1] = s.p.y+dp.y*fraction;
            out[2] = s.t+dt*fraction;
            out[3] = peak;
            return true;
        }
        s = {s.t+dt, s.p+dp, s.v+dv};
    }
    return false;
}
}

extern "C" int mach_sweep(const Air* air, const Air* temperature, const State* starts,
                          const double* beta, int n, int law, double scale, double* out) {
    if (law < 0 || law > 2 || scale <= 0) return 0;
    for (int i = 0; i < n; ++i) {
        if (!integrate({air, {}, false}, {temperature, {}, false},
                       starts[i], beta[i], law, scale, out+4*i)) return 0;
    }
    return 1;
}

// Air-relative flight direction at each stored state for the replay. Keep
// the state in full precision until after subtracting the local wind.
extern "C" int relative_vectors(const Air* air, const State* path, int n, V* out) {
    static_assert(sizeof(V) == 3*sizeof(double));
    Field field{air, {}, false};
    for (int i = 0; i < n; ++i) {
        const auto& s = path[i];
        const auto a = field.at(s.p, s.t);
        const V rel = s.v-V{a.e, a.n, a.w};
        if (a.rho <= 0 || rel.norm() <= 1.e-8) return 0;
        out[i] = rel*(1/rel.norm());
    }
    return 1;
}
