"""Which changes at the aircraft could have the size, speed and shape of the slow nose-down change?

Extends pitch_model.py and combined_upset.py with along-track and sideways gusts, thrust, drag and Mach effects,
and turns candidate mechanisms into time histories. Run from the project root with NumPy, SciPy and a C++ compiler.
See docs/slow-change.md.
  python3 scripts/slow_change.py --check      compare the solver with combined_upset.py
  python3 scripts/slow_change.py              every part, about half an hour with two workers on a busy laptop
  python3 scripts/slow_change.py --part gap   one part: gap, mechanisms, later or apart
"""
import os

# ruff: noqa: E402
for name in ("OPENBLAS_NUM_THREADS", "VECLIB_MAXIMUM_THREADS", "OMP_NUM_THREADS"):
    os.environ.setdefault(name, "1")
import argparse
import ctypes as ct
import json
import subprocess
import tempfile
from multiprocessing import Pool
from pathlib import Path
from time import perf_counter
import numpy as np
from scipy.optimize import least_squares
from scipy.stats import qmc
import combined_upset as cu
import lift_history as lift
import pitch_model as pitch

OUT = lift.DATA / "slow-change.json"
SIGMA = np.array(lift.SIGMA)
T0, T1, STEP = 64090.0, 64113.0, 0.05
END = 64123.0  # 17:48:43, the end of the partial return

# --- Fixed before running ---------------------------------------------------
RANGE = 9.1    # highest misfit of the correct answer in the made-up flights of combined-upset.md
WAYS = ("alone", "thrust change", "full help")
SEEDS, STARTS = (3, 11), 24
NAMES = ["mass", "chord", "gyration", "slope", "stability", "damping", "thrust", "glide", "dv", "dh", "dz",
         "onset", "size", "seconds",                    # change of balance angle, deg, spread evenly over this time
         "size2", "start2", "seconds2", "size3", "start3", "seconds3",  # further parts, starting after the onset
         "on", "off",                                   # a run broken into bursts, s
         "lag", "held",                                 # first-order delay, s. Share of the change that shrinks as 1 / dynamic pressure
         "wz", "wz_start", "wz_grow", "wz_hold",        # rising air, m/s
         "wx", "wx_start", "wx_grow", "wx_hold",        # tailwind, m/s
         "wy", "wy_start", "wy_grow", "wy_hold",        # wind from the side, m/s
         "dthrust", "thrust_start", "thrust_seconds", "arm",  # thrust / weight, s after the onset, s, m above the center of gravity
         "induced", "rise_mach", "rise", "drag",        # share of induced drag, start and slope of the drag rise, added drag with the change
         "tuck_mach", "tuck",                           # start and size of a balance angle that follows Mach, deg per unit
         "firm_mach", "firm",                           # pitch stability: change per 0.1 of Mach, change with the event (shares)
         "cg", "lost",                                  # forward shift of the center of gravity (share of chord), lost lift coefficient
         "back", "back_start", "back_seconds"]          # later nose-up change, deg, and its clock time
AT = {k: i for i, k in enumerate(NAMES)}
DEFAULT = {"seconds": 1, "seconds2": 1, "seconds3": 1, "wz_grow": 1, "wx_grow": 1, "wy_grow": 1, "thrust_seconds": 1,
           "induced": 0.4, "rise_mach": 0.8, "rise": 8, "tuck_mach": 0.76, "back_start": 64200, "back_seconds": 1, "onset": 64200}
BASE = dict(zip(NAMES, [*pitch.AIRFRAME.values(), *pitch.STATE]))
ONSET = {"onset": pitch.ONSET}
STEADY = ONSET | {"size": (-15, 5), "seconds": (1, 25)}
SUDDEN = ONSET | {"size": (-15, 5), "seconds": 0.5}
WHEN = {"start": (-10, 15), "grow": (0.5, 15), "hold": (0, 25)}


def wind(axis, size):
    return {axis: size} | {f"{axis}_{k}": v for k, v in WHEN.items()}


THRUST = {"thrust": (0.0, 0.13), "dthrust": (-0.13, 0.13), "thrust_start": (-10, 20), "thrust_seconds": (1, 8)}
DRAG = {"glide": (9, 18), "induced": (0.2, 0.7), "rise_mach": (0.74, 0.84), "rise": (0, 30)}
# Set after the first results. The limits above allow 2.6 times the drag at Mach 0.80, a normal cruise speed. These allow 15% more there.
TIGHT = {"glide": (11, 16), "induced": (0.3, 0.6), "rise_mach": (0.79, 0.84), "rise": (0, 15)}
MACH = {"tuck_mach": (0.72, 0.85), "tuck": (-15, 15)}
FIRM = {"firm_mach": (-0.5, 1.0)}
# Part 1. Each effect alone and with a steady change.
GAP = {f"tailwind {a:+g}": wind("wx", a) for a in (-15, -10, -5, -2.5, 2.5, 5, 10, 15)}
GAP |= {f"rising air {a:+g}": wind("wz", a) for a in (-20, -5, 5, 10, 20, 30)}
GAP |= {f"thrust {a:+g}": THRUST | {"dthrust": a} for a in (-0.08, -0.06, -0.04, -0.02, 0.04)}
GAP |= {f"thrust, stability {a:g}": THRUST | {"stability": a} for a in (-0.64, -1.07, -1.8)}
# The earlier climb at 1,252 ft/min (climb-performance.md) needs thrust of about 0.09-0.12 of weight at a lift/drag of 11-16. These stay at or below 0.11.
MODEST = THRUST | {"thrust": (0.0, 0.11), "dthrust": (-0.11, 0.0)}
GAP |= {"thrust below 0.11": MODEST, "thrust below 0.11 and rising air +5": MODEST | wind("wz", 5)}
GAP |= {f"side wind {a:g}": wind("wy", a) for a in (10, 20)}
GAP |= {"thrust": THRUST, "drag law, wide": DRAG, "drag law": TIGHT, "Mach trim change": MACH, "Mach trim change, wide": MACH | {"tuck": (-60, 60)}, "stability with Mach": FIRM,
        "all but wind": THRUST | TIGHT | MACH | FIRM}
MILD = wind("wz", (-5, 5)) | wind("wx", (-5, 5))
# Help levels were reset after part 1 showed that thrust closes the gap and gusts of 5 m/s do not.
HELP = {"alone": {}, "thrust change": THRUST, "full help": MILD | THRUST | TIGHT}
# Part 2. Balance angle per degree of stabilizer is TRIM / slope, so limits are applied through `effect` below.
# deg/s of stabilizer. 65-69 s from stop to stop over 7.5 to 11 deg, and 14-20 s for the fast rate.
SLOW, FAST = (0.109, 0.169), (0.375, 0.79)
TRAVEL = 4.7   # largest nose-down travel left, deg of stabilizer
LEFT = (0.0, 0.9)     # largest effect of losing the left elevator from neutral, deg of balance angle
STAGES = {"size": (-0.9, 0), "seconds": 0.5, "size2": (-0.9, 0), "start2": (0.5, 12), "seconds2": 0.5, "size3": (-0.9, 0), "start3": (12, 25), "seconds3": 0.5}
FREE3 = STAGES | {k: (-8, 0) for k in ("size", "size2", "size3")}
CASES = {
    "trim run, slow rate": ONSET | {"rate": SLOW, "effect": pitch.TRIM, "seconds": (1, 30)},
    "trim run, fast rate": ONSET | {"rate": FAST, "effect": pitch.TRIM, "seconds": (0.5, 10)},
    "trim in short bursts": ONSET | {"rate": SLOW, "effect": pitch.TRIM, "seconds": (1, 30), "on": (0.3, 3), "off": (0.3, 3)},
    "elevator drifting": ONSET | {"size": (-8, 0), "seconds": (1, 30)},
    "elevator settling": ONSET | {"size": (-12, 0), "seconds": 0.5, "lag": (2, 30)},
    "elevator under a constant force": ONSET | {"size": (-12, 0), "seconds": (1, 30), "held": 1},
    "one sudden change, any size": SUDDEN,
    "left elevator lost from neutral": ONSET | {"size": (-0.9, 0), "seconds": 0.5},
    "left elevator, three stages from neutral": ONSET | {"size": (-0.3, 0), "seconds": 0.5, "size2": (-0.3, 0), "start2": (0.5, 12), "seconds2": 0.5,
                                                         "size3": (-0.3, 0), "start3": (12, 25), "seconds3": 0.5},
    "two stages, any size": ONSET | {k: v for k, v in FREE3.items() if k[-1] != "3"},
    "three stages, any size": ONSET | FREE3,
    "tail ice, slow": ONSET | {"size": (-1.7, 0), "seconds": (5, 30), "firm": (-0.5, 0)},
    "tail ice shed at once": ONSET | {"size": (-1.7, 1.7), "seconds": 0.5, "firm": (-0.5, 0.5)},
    "wing loses lift, up to 10%": ONSET | {"seconds": (1, 30), "lost": (0, 0.04), "drag": (0, 1)},
    "wing loses lift, any size": ONSET | {"seconds": (1, 30), "lost": (0, 0.5), "drag": (0, 1)},
    "center of gravity, up to 4%": ONSET | {"seconds": (1, 30), "cg": (0, 0.04)},
    "center of gravity, any shift": ONSET | {"seconds": (1, 30), "cg": (0, 0.6)},
    "thrust change": ONSET | THRUST | {"arm": (0, 0.7)},
    "Mach tuck alone": {"onset": 64093.0} | MACH | {"tuck": (-60, 0)},
    "small sudden change, then Mach tuck": ONSET | {"size": (-0.9, 0), "seconds": 0.5} | MACH | {"tuck": (-60, 0)},
    # Added after the first results. Below its Mach limit a certified airplane must not dive away from a small gain in speed (14 CFR 25.173, 25.175).
    # Level flight needs 2 * lift coefficient / lift slope / Mach less angle, about 11 deg per unit, so a stronger nose-down trend fails that rule.
    "small sudden change, then tuck a certified airplane may have": ONSET | {"size": (-0.9, 0), "seconds": 0.5} | MACH | {"tuck": (-11, 0)},
    # Added December 25, 2026, after a wider search of an older case found it. The cases above allowed at most half the pitch stability to go.
    # With none left, a small push grows slowly by itself.
    "sudden loss of pitch stability": ONSET | {"size": (-0.9, 0), "seconds": 0.5, "firm": (-1.6, 0)},
    # Hypothesis: one elevator accounts for 16% of the tail contribution, by area. With a tail moment of 1.8 to 3.2 per rad and 60 to 90% of the angle of attack reaching the tail,
    # losing it takes away 0.17 to 0.46 per rad of stability. The largest loss is allowed here, from the weakest and from a typical starting value.
    "left elevator lost, stability -0.40 before": ONSET | {"stability": -0.40, "size": (-0.9, 0), "seconds": 0.5, "firm": (-0.46 / 0.40, 0)},
    "left elevator lost, stability -0.50 before": ONSET | {"stability": -0.50, "size": (-0.9, 0), "seconds": 0.5, "firm": (-0.46 / 0.50, 0)},
    "left elevator lost, stability -0.64 before": ONSET | {"stability": -0.64, "size": (-0.9, 0), "seconds": 0.5, "firm": (-0.46 / 0.64, 0)},
    # Added December 25, 2026. The NASA static margin fraction is an assumed proxy for a change in Cm_alpha.
    # The 1.7-degree bound is an input. Figure 4 is not calibrated in degrees. See docs/tail-damage.md.
    "tail loss, with half the damping": ONSET | {"damping": tuple(v / 2 for v in pitch.AIRFRAME["damping"]), "size": (-0.9, 0), "seconds": 0.5, "firm": (-1.6, 0)},
    "wind-tunnel elevator loss, stability -0.40 before": ONSET | {"stability": -0.40, "size": (-1.7, 0), "seconds": 0.5, "firm": (-0.23 / 0.40, 0)},
    # Added December 25, 2026, with elevator_spring.py, and fixed before fitting. A failed spring in the elevator linkage takes away up to 0.08 per rad
    # and pushes the balance angle by up to 0.8 deg. A part that broke loose could push harder, so the second case allows any push. The third frees
    # both elevators completely (0.50 per rad, the top of the range in tail_damage.py), also with any push.
    "failed elevator spring, stability -0.40 before": ONSET | {"stability": -0.40, "size": (-0.8, 0), "seconds": 0.5, "firm": (-0.08 / 0.40, 0)},
    "failed elevator spring, any push, stability -0.40 before": ONSET | {"stability": -0.40, "size": (-15, 5), "seconds": 0.5, "firm": (-0.08 / 0.40, 0)},
    "both elevators freed, any push, stability -0.64 before": ONSET | {"stability": -0.64, "size": (-15, 5), "seconds": 0.5, "firm": (-0.50 / 0.64, 0)},
    "small sudden change, then tuck only above Mach 0.77": ONSET | {"size": (-0.9, 0), "seconds": 0.5} | {"tuck_mach": (0.77, 0.85), "tuck": (-60, 0)},
}
# Fits that need more than anything published supports. They are shown but not carried on. Set after the first results.
BEYOND = ("both elevators freed, any push, stability -0.64 before", "tail loss, with half the damping", "wind-tunnel elevator loss, stability -0.40 before", "left elevator lost, stability -0.40 before", "left elevator lost, stability -0.50 before", "wing loses lift, any size", "center of gravity, any shift", "Mach tuck alone", "small sudden change, then Mach tuck")
# Part 3. What happens after 17:48:31, on top of each survivor.
BACK = {"nothing more": {}, "one sudden return": {"back": (0, 8), "back_start": (64106, 64122), "back_seconds": 0.5},
        "trim run back, slow rate": {"back_rate": SLOW, "back_start": (64106, 64122), "back_seconds": (0.5, 20)},
        "second change": {"back": (0, 8), "back_start": (64106, 64122), "back_seconds": (0.5, 15)},
        "effect shrinks as 1 / dynamic pressure": {"held": 1}, "nose-up trim with Mach, up to 15": {"tuck_mach": (0.76, 0.9), "tuck": (0, 15)},
        "nose-up trim with Mach, any size": {"tuck_mach": (0.76, 0.9), "tuck": (0, 150)}, "firmer with Mach": {"firm_mach": (0, 1.0)}}
# The simple drag law misses the sharp rise after 17:48:34, so the longer fits let it vary.
LATE = {"induced": (0.2, 0.7), "rise_mach": (0.74, 0.88), "rise": (0, 80)}
# Made-up turbulence. Dryden-like, with the 1,750 ft scale used above 2,000 ft. The strengths, in m/s, are assumed.
ROUGH, SCALE = (0.0, 1.5, 3.0), 533.0

CODE = r"""
#include <algorithm>
#include <cmath>
#include <vector>
static const double G=9.80665,deg=180/M_PI,S=24.57;
static double at(double x,const double* X,const double* Y,int n){
  if(x<=X[0])return Y[0]; if(x>=X[n-1])return Y[n-1];
  const int k=std::upper_bound(X,X+n,x)-X-1; return Y[k]+(Y[k+1]-Y[k])/(X[k+1]-X[k])*(x-X[k]);
}
static double clip(double x){return std::min(1.,std::max(0.,x));}
static double gust(double s,const double* g){s-=g[1];return g[0]?g[0]*clip(s/g[2])*(1-clip((s-g[2]-g[3])/g[2])):0;}
struct Air{const double *h,*rho,*T;int n;};
// frame: 1 lets the wind's own change alter the airspeed, 0 repeats the earlier scripts. phi: bank inferred from the path, or null.
static void fly(const double* p,int frame,const double* times,const double* tail,const double* rough,const double* phi,
                int steps,double dt,const double* state,Air a,double* out,double dCla,double dCmq,const double* released){
  const double mass=p[0],chord=p[1],gyr=p[2],slope=p[3],stab=p[4],damp=p[5],thrust=p[6],glide=p[7];
  double gs=state[0]+p[8],uz=state[2]+p[10],h=state[1]+p[9],air=gs-tail[0],lagged=0,turned=0,side=0,rate=0;
  // Level flight before any gust sets the trimmed lift coefficient.
  const double inertia=mass*gyr*gyr,q0=.5*at(h,a.h,a.rho,a.n)*(air*air+uz*uz),trim=mass*G/(q0*S); double theta=std::atan2(uz,air);
  for(int k=0;k<steps;++k){
    const double t=times[k],s=t-p[11];
    double run=clip(s/p[13]);
    if(p[21]>0){const double c=p[20]+p[21],n=std::floor(std::max(s,0.)/c);run=clip((n*p[20]+std::min(std::max(s,0.)-n*c,p[20]))/p[13]);}
    double change=p[12]*run+p[14]*clip((s-p[15])/p[16])+p[17]*clip((s-p[18])/p[19]);
    const double wx=gust(s,p+28)+rough[2*k],wz=gust(s,p+24)+rough[2*k+1],wy=gust(s,p+32);
    // Forward airspeed. In the corrected frame ground speed is the state and the wind is subtracted from it.
    const double ux=frame?gs-tail[k]-wx:air-wx,az=uz-wz;
    if(p[32]){turned+=dt*(wy-turned)/1.5;}
    const double beta=(wy-turned)/ux,v=std::sqrt(ux*ux+az*az+beta*beta*ux*ux),fl=std::atan2(az,ux),al=theta-fl;
    const double rho=at(h,a.h,a.rho,a.n),q=.5*rho*v*v,mach=v/std::sqrt(1.4*287.05*at(h,a.h,a.T,a.n));
    if(p[22]>0){lagged+=dt*(change-lagged)/p[22];change=lagged;}
    if(p[23]>0)change*=1-p[23]+p[23]*q0/q;
    change+=p[45]*std::max(mach-p[44],0.)+p[50]*clip((t-p[51])/p[52]);
    const double push_=thrust+p[36]*clip((s-p[37])/p[38]),T=std::max(push_,0.);
    const double cl=trim+(slope+dCla*run)*al-p[49]*run,r=cl/trim;
    const double cd=trim/glide*((1-p[40])+p[40]*r*r+p[43]*run)*(1+p[42]*std::max(mach-p[41],0.))+.7*beta*beta,F=q*S/mass,up=cl*(phi?std::cos(phi[k]):1);
    double ax=F*(-up*std::sin(fl)-cd*std::cos(fl))+T*G*std::cos(theta),ay=F*(up*std::cos(fl)-cd*std::sin(fl))+T*G*std::sin(theta)-G;
    double* o=out+6*k;o[0]=h;o[1]=frame?gs:air+tail[k];o[2]=uz;o[3]=side/gs*deg;
    const double firm=stab*(1+p[46]*(mach-.74)/.1+p[47]*run);
    o[4]=firm==0?NAN:change*stab/firm;o[5]=mach;  // the angle at which the aircraft would balance
    const double m=firm*al-stab*change/deg+(damp+dCmq*run)*chord/(2*v)*rate-cl*p[48]*run-(T-thrust)*mass*G*p[39]/(q*S*chord);
    double moment=m,pitch_inertia=inertia;
    if(released && run>0){
      // Retained aircraft only. Each departing element carries its local
      // velocity. No extra recoil. T is still referenced to initial weight.
      const double loss=run*released[0],frac=loss/(mass-loss),aft=released[1],high=released[2];
      const double normal=cl*std::cos(al)+cd*std::sin(al);
      const double axial=cl*std::sin(al)-cd*std::cos(al)+T*mass*G/(q*S);
      moment-=frac*(aft*normal+high*axial)/chord;
      pitch_inertia-=mass*frac*(aft*aft+high*high);
      ax*=1+frac;
      ay+=(ay+G)*frac;
    }
    side+=dt*F*.7*beta;
    rate+=dt*q*S*chord*moment/pitch_inertia;theta+=dt*rate;gs+=dt*ax;air+=dt*ax;uz+=dt*ay;h+=dt*uz;
  }
}
extern "C" void run(int frame,const double* p,int n,int dims,const double* times,const double* tail,const double* rough,const double* phi,int steps,double dt,
                    const double* state,const double* H,const double* R,const double* T,int air,const double* reports,const double* seen,int count,const double* sigma,double* out,double dCla,double dCmq,const double* released){
  std::vector<double> path(6*steps);
  for(int i=0;i<n;++i){
    fly(p+i*dims,frame,times,tail,rough,phi,steps,dt,state,{H,R,T,air},path.data(),dCla,dCmq,released);
    if(!count){std::copy(path.begin(),path.end(),out+6L*steps*i);continue;}
    for(int k=0;k<count;++k){
      const double s=(reports[k]-times[0])/dt;const int j=std::min(int(s),steps-2);
      for(int c=0;c<4;++c)out[(long)i*4*count+4*k+c]=((path[6*j+c]*(1-s+j)+path[6*j+6+c]*(s-j))-seen[4*k+c])/sigma[c];
    }
  }
}
"""
LIBRARY = None


def library():
    global LIBRARY
    if LIBRARY is None:
        with tempfile.TemporaryDirectory() as d:
            source, built = Path(d) / "slow.cpp", Path(d) / "slow.so"
            source.write_text(CODE)
            subprocess.run(["c++", "-std=c++17", "-shared", "-fPIC", "-O3", str(source), "-o", str(built)], check=True)
            LIBRARY = ct.CDLL(str(built)).run
        q = ct.c_void_p
        LIBRARY.argtypes = [ct.c_int, q, ct.c_int, ct.c_int, q, q, q, q, ct.c_int, ct.c_double, q, q, q, q, ct.c_int, q, q, ct.c_int, q, q, ct.c_double, ct.c_double, q]
        LIBRARY.restype = None
    return LIBRARY


class Flight:
    """One flight record, real or made up. `late` runs to 17:48:43 with the bank inferred from the path in lift_history."""

    def __init__(self, t, seen, state, profile, late=False, tilt=None, frame=1, *, start=T0, step=STEP):
        self.t, self.seen, self.state = np.ascontiguousarray(t, float), np.ascontiguousarray(seen, float), np.array(state, float)
        self.air, self.late, self.tilt, self.frame = [np.ascontiguousarray(a, float) for a in profile], late, tilt, frame
        self.step = step
        # Optional, signed changes in lift slope and pitch damping during
        # the primary event. Defaults preserve the earlier model.
        self.dCla = self.dCmq = 0.
        # Optional [mass (kg), distance aft (m), height (m)] of a departing section.
        self.released = None
        self.times = np.arange(start, (END if late else T1) + step / 2, step)
        assert self.t.min() >= start and self.t.max() <= (END if late else T1)
        self.tail = np.array([w[0] * np.sin(lift.TRACK) + w[1] * np.cos(lift.TRACK) for w in map(lift.wind, self.times)])
        self.phi = np.ascontiguousarray(np.interp(self.times, *tilt)) if late else None
        self.calm = np.zeros((len(self.times), 2))

    def call(self, p, path=False, rough=None, side=0.0):
        p = np.ascontiguousarray(np.atleast_2d(p), float)
        count = 0 if path else len(self.t)
        out = np.empty((len(p), len(self.times), 6) if path else (len(p), 4 * count))
        rough = np.ascontiguousarray(self.calm if rough is None else rough, float)
        sigma = np.array([*SIGMA, side or 1e9])  # track counts only for a side wind
        at = lambda a: a.ctypes.data if a is not None else None  # noqa: E731
        released = None if self.released is None else np.ascontiguousarray(self.released, float)
        if released is not None:
            assert released.shape==(3,) and 0<=released[0]<p[:,0].min()
            assert np.all((p[:,0]-released[0])*p[:,2]**2 > released[0]*np.dot(released[1:],released[1:]))
        library()(self.frame, at(p), len(p), p.shape[1], at(self.times), at(self.tail), at(rough), at(self.phi), len(self.times), self.step,
                  at(self.state), *(at(a) for a in self.air), len(self.air[0]), at(self.t), at(self.seen), count, at(sigma), at(out), self.dCla, self.dCmq, at(released))
        return out

    def fit(self, case, seeds=SEEDS, starts=STARTS, given=(), warm=()):
        """Best misfit and parameters. `case` maps names to a value or a pair of limits. `rate` and `effect` give size through the stabilizer."""
        case = BASE | case | (LATE if self.late else {})
        keys = [*NAMES, "rate", "effect", "back_rate"]
        base = np.array([DEFAULT.get(k, 0.0) for k in keys], float)
        free, lo, hi = [], [], []
        for k, v in case.items():
            i = keys.index(k)
            if np.isscalar(v):
                base[i] = v
            else:
                base[i] = v[0]
                free.append(i)
                lo.append(v[0])
                hi.append(v[1])
        lo, hi, trim, side = np.array(lo, float), np.array(hi, float), "rate" in case, 0.5 if "wy" in case else 0.0

        def full(x):
            p = np.repeat(base[None], len(x), 0)
            p[:, free] = x
            if trim:
                on, per = np.minimum(p[:, AT["seconds"]], TRAVEL / p[:, -3]), np.degrees(p[:, -2] / p[:, AT["slope"]])  # the run ends at the stop
                p[:, AT["seconds"]], p[:, AT["size"]] = on, -on * p[:, -3] * per
                if "back_rate" in case:
                    p[:, AT["back"]] = p[:, AT["back_seconds"]] * p[:, -1] * per
            return p
        call = lambda x: self.call(full(x)[:, :-3], side=side)  # noqa: E731
        step = 1e-5 * (hi - lo)

        def slopes(x):
            s = np.where(x + step > hi, -step, step)
            a = call(np.vstack([x, x + np.diag(s)]))
            return ((a[1:] - a[0]) / s[:, None]).T
        ends = []
        for seed in seeds:
            x = qmc.scale(qmc.Sobol(len(lo), seed=seed).random(4096), lo, hi)
            # The broad stability search includes divergent trajectories.
            # Discard those trial starts before the local solver sees them.
            with np.errstate(over="ignore", invalid="ignore"):
                score = (call(x) ** 2).sum(1)
            score[~np.isfinite(score)] = np.inf
            assert np.isfinite(score).sum() >= starts
            x = [*x[np.argsort(score)[:starts]], *(np.clip(np.asarray(g)[free], lo + 0.02 * (hi - lo), hi - 0.02 * (hi - lo)) for g in given)]
            # Additional exact seeds for resolution checks. No effect on the original search.
            x.extend(np.asarray(w)[free] for w in warm)
            runs = []
            for v in x:
                v = np.clip(v, lo + 1e-9 * (hi - lo), hi - 1e-9 * (hi - lo))
                z = least_squares(lambda x: call(x[None])[0], v, jac=slopes, bounds=(lo, hi), x_scale=hi - lo, max_nfev=80)
                runs.append((2 * z.cost, tuple(z.x)))
            ends.append(min(runs))
        best = min(ends)
        p = full(np.array([best[1]]))[0]
        parts = (self.call(p[:-3])[0].reshape(-1, 4) ** 2)[:, :3].sum(0)  # leaves out the track, so side winds compare with the rest
        assert np.isfinite(parts).all() and np.isfinite(p).all()
        return {"misfit": float(parts.sum()), "parts": parts, "p": p[:-3], "all": p, "rate": p[-3], "effect": p[-2], "back_rate": p[-1], "spread": max(ends)[0] - best[0]}


def real(late=False, frame=1):
    noise = json.loads((lift.DATA / "lift-history.json").read_text())["noise"]
    d, state, profile = pitch.setup(lift.DATA / "a9ab17.json", noise)
    use = (d["t"] >= T0) & (d["t"] <= (END if late else T1)) & np.isfinite(d["gs"]) & np.isfinite(d["rate"])
    track = np.degrees(np.arctan2(d["x"][1], d["y"][1]))[use]
    s = np.array([r[:5] for r in json.loads((lift.DATA / "lift-history.json").read_text())["series"]])
    tilt = (s[:, 0], np.arctan2(s[:, 2], s[:, 3]))
    return Flight(d["t"][use], np.stack([d["geo"][use], d["gs"][use], d["rate"][use], track - track[0]], 1), state, profile, late, tilt, frame)


def turbulence(times, sigma, rng):
    """Along-track and vertical gusts with a Dryden-like memory, starting from zero so that the first report fits the state."""
    out, keep = np.zeros((len(times), 2)), np.exp(-STEP / (SCALE / 230))
    for k in range(1, len(times)):
        out[k] = keep * out[k - 1] + sigma * np.sqrt(1 - keep**2) * rng.normal(size=2)
    return out


def pretend(f, p, seed, sigma=0.0):
    """The same reports from a known flight, with the delays and rounding used in combined_upset.py."""
    rng = np.random.default_rng(seed)
    path = f.call(p, path=True, rough=turbulence(f.times, sigma, rng))[0]
    late = lambda: np.maximum(f.t - rng.uniform(0, 0.45, len(f.t)), T0)  # noqa: E731
    seen = np.stack([np.round(np.interp(late(), f.times, path[:, k]) / u) * u for k, u in enumerate((7.62, lift.KNOT, 64 * lift.FT / 60))]
                    + [np.interp(late(), f.times, path[:, 3])], 1)
    return Flight(f.t, seen, f.state, f.air, f.late, f.tilt, f.frame)


def balance(f, p):
    """Whole change of balance angle over the fit, and the time from 10% to 90% of it."""
    path = f.call(p, path=True)[0]
    x = path[:, 4] - path[0, 4]
    low = np.argmin(x)
    if x[low] > -0.05:
        return 0.0, None
    a, b = (np.argmax(x <= s * x[low]) for s in (0.1, 0.9))
    return round(float(x[low]), 2), round(float((b - a) * f.step), 1)


def describe(f, r, case):
    # With no pitch stability left there is no angle at which the aircraft would balance.
    change, seconds = balance(f, r["p"]) if r["p"][AT["firm"]] > -0.9 else (None, None)
    keep = {k: round(float(r["p"][AT[k]]), 4) for k in case if k in AT and not np.isscalar(case[k])}
    if "rate" in case:
        keep |= {"rate": round(float(r["rate"]), 3), "effect": round(float(r["effect"]), 3), "stabilizer": round(float(r["rate"] * r["p"][AT["seconds"]]), 2)}
    if "back_rate" in case:
        keep["back_rate"] = round(float(r["back_rate"]), 3)
    path = f.call(r["p"], path=True)[0]
    return {"misfit": round(r["misfit"], 1), "spread": round(r["spread"], 1), "parts": np.round(r["parts"], 1).tolist(), "balance_deg": change,
            "seconds_10_to_90": seconds, "track_deg": round(float(np.ptp(path[:, 3])), 1), "fit": keep}


def job(a):
    """One fit of the real record. Runs in its own process."""
    name, case, late, frame = a
    f = real(late, frame)
    r = f.fit(case)
    return describe(f, r, case) | {"name": name}, r["p"].tolist()


def check():
    rng, f, old = np.random.default_rng(1), real(frame=1), cu.real("pitch")
    b = [*BASE.values(), *STEADY.values(), cu.START, (-30, 30), cu.GROW, cu.HOLD]
    a = np.column_stack([rng.uniform(*v, 200) for v in b])
    want = old.call(a, "gradual", path=True)
    p = np.repeat(np.array([[DEFAULT.get(k, 0.0) for k in NAMES]]), 200, 0)
    for i, k in enumerate([*NAMES[:14], "wz_start", "wz", "wz_grow", "wz_hold"]):
        p[:, AT[k]] = a[:, i]
    gap = float(np.abs(f.call(p, path=True)[..., :3] - want).max())
    print(f"largest gap from combined_upset.py {gap:.1e}", flush=True)
    assert gap < 1e-6
    return gap


def gap_part(pool, note, file):
    jobs = [("earlier equations, steady change", STEADY, False, 0), ("steady change", STEADY, False, 1), ("sudden change", SUDDEN, False, 1)]
    jobs += [("earlier equations, sudden change", SUDDEN, False, 0)]
    jobs += [(f"{k} | {w}", v | (STEADY if w == "steady" else ONSET | {"onset": 64093.0}), False, 1) for k, v in GAP.items() for w in ("steady", "alone")]
    rows, best = [], {}
    for r, p in pool.imap(job, jobs, 1):
        rows.append(r)
        best[r["name"]] = p
        note(r)
    file["gap"] = rows
    # How rough can the air be before a plain steady change, which is the truth here, scores as badly as the real record?
    file["rough"] = [{"sigma": s, "truth": t, "steady_sudden": pool.map(rough, [(best[f"{t} change"], 7000 + k, s, t) for k in range(24)], 1)}
                     for t in ("steady", "sudden") for s in ROUGH]
    for r in file["rough"]:
        note(r)


def rough(a):
    p, seed, sigma, _ = a
    f = pretend(real(), np.array(p), seed, sigma)
    return [round(f.fit(c, SEEDS[:1], 12)["misfit"], 1) for c in (STEADY, SUDDEN)]


def mechanism(k):
    """One mechanism with each level of help. Every level also starts from the answer of the level before."""
    f, given, out = real(), [], []
    for w in WAYS:
        case = HELP[w] | CASES[k]
        r = f.fit(case, given=given)
        given = [r["all"]]
        out.append((describe(f, r, case) | {"name": f"{k} | {w}"}, r["p"].tolist()))
    return out


def mechanism_part(pool, note, file):
    only = file.pop("only", "")
    rows = [r for r in file.get("mechanisms", []) if only and not r["name"].startswith(only)]
    best = {r["name"]: file["mechanism_p"][r["name"]] for r in rows}
    for found in pool.imap(mechanism, [k for k in CASES if k.startswith(only)], 1):
        for r, p in found:
            rows.append(r)
            best[r["name"]] = p
            note(r)
    file["mechanisms"], file["mechanism_p"] = rows, best


def survivors(file):
    """Cases inside the made-up range, with the least help that gets them there."""
    score = {r["name"]: r["misfit"] for r in file["mechanisms"]}
    return {k: next(w for w in WAYS if score[f"{k} | {w}"] <= RANGE) for k in CASES if k not in BEYOND and min(score[f"{k} | {w}"] for w in WAYS) <= RANGE}


def later_part(pool, note, file):
    """Survivors carried to 17:48:43, first with one continuing cause, then with a second change."""
    file.pop("later", None)
    jobs = [(f"{k} | {b} | {w}", HELP[w] | CASES[k] | v, True, 1) for k, w in survivors(file).items() for b, v in BACK.items()
            if "back_rate" not in v or "rate" in CASES[k]]
    rows, best = [], {}
    for r, p in pool.imap(job, jobs, 1):
        rows.append(r)
        best[r["name"]] = p
        note(r)
    file["later"] = rows
    # The range that the correct answer reaches in made-up flights over the longer interval.
    way = survivors(file)["trim run, slow rate"]
    p = best[f"trim run, slow rate | second change | {way}"]
    file["later_range"] = [{"sigma": s, "misfit": sorted(pool.map(again, [(p, 8000 + k, s) for k in range(24)], 1))} for s in ROUGH[:2]]
    # Can the way back be told apart? Three returns after two kinds of first change, each fitted with all six pairs.
    truth = {f"{a}, {b}": best[f"{a} | {c} | {way}"] for a in RETURNS[0] for b, (c, _) in RETURNS[1].items()}
    jobs = [(t, p, 9000 + 10 * i + k, s) for i, (t, p) in enumerate(truth.items()) for s in ROUGH[:2] for k in range(3)]
    file["later_apart"] = []
    for r in pool.imap(returns, jobs, 1):
        file["later_apart"].append(r)
        note(r)


SECOND = BACK["second change"]
RETURNS = (("trim run, slow rate", "three stages, any size"),
           {"sudden return": ("second change", SECOND | {"back_seconds": 0.5}), "slow return": ("second change", SECOND | {"back_seconds": (5, 15)}),
            "nose-up with Mach": ("nose-up trim with Mach, any size", BACK["nose-up trim with Mach, any size"])})


def again(a):
    p, seed, sigma = a
    f = pretend(real(True), np.array(p), seed, sigma)
    return round(f.fit(HELP[WAYS[1]] | CASES["trim run, slow rate"] | SECOND, SEEDS[:1], 12)["misfit"], 1)


def returns(a):
    name, p, seed, sigma = a
    p = np.array(p)
    if not name.endswith("Mach"):  # the same first change and return size, given back at once or over 9 s
        p[AT["back_seconds"]] = 0.5 if "sudden" in name else 9.0
    f = pretend(real(True), p, seed, sigma)
    fits = {f"{k}, {b}": round(f.fit(HELP[WAYS[1]] | CASES[k] | v, SEEDS[:1], 12)["misfit"], 1) for k in RETURNS[0] for b, (_, v) in RETURNS[1].items()}
    return {"truth": name, "sigma": sigma, "misfit": fits}


def apart(a):
    name, p, seed, sigma, names = a
    f = pretend(real(), np.array(p), seed, sigma)
    return {"truth": name, "sigma": sigma, "misfit": {k: round(f.fit(HELP[w] | CASES[k], SEEDS[:1], 12)["misfit"], 1) for k, w in names.items()}}


def apart_part(pool, note, file):
    """Made-up flights from every survivor, each fitted by every survivor with the same help."""
    names = survivors(file)
    jobs = [(k, file["mechanism_p"][f"{k} | {w}"], 6000 + 100 * i + j, s, names) for i, (k, w) in enumerate(names.items()) for s in ROUGH[:2] for j in range(3)]
    file["apart"] = []
    for r in pool.imap(apart, jobs, 1):
        file["apart"].append(r)
        note(r)


PARTS = {"gap": gap_part, "mechanisms": mechanism_part, "later": later_part, "apart": apart_part}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    parser.add_argument("--part", choices=PARTS)
    parser.add_argument("--only", default="", help="refit mechanisms whose names start with this")
    parser.add_argument("--workers", type=int, default=2)
    parser.add_argument("--output", type=Path, default=OUT)
    args = parser.parse_args()
    began = perf_counter()
    note = lambda *a: print(f"{perf_counter() - began:5.0f} s", *a, flush=True)  # noqa: E731
    gap = check()
    if args.check:
        return
    file = json.loads(args.output.read_text()) if args.output.exists() else {}
    file |= {"interval": [T0, T1, END], "sigma": lift.SIGMA, "solver_gap": gap, "range": RANGE, "only": args.only}
    with Pool(args.workers) as pool:
        for k in [args.part] if args.part else PARTS:
            PARTS[k](pool, note, file)
            file.pop("only", None)
            args.output.write_text(json.dumps(file, separators=(",", ":")) + "\n")
    note("done")


if __name__ == "__main__":
    main()
