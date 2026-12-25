"""Can a weaker gust and a smaller change of lift share the first upset, and could the data tell?

Uses the models, limits and error scales of lift_history.py and pitch_model.py, with a gust that has its
own start, growth and end. The equations are repeated in C++ for speed and checked against both scripts.
Run from the project root with NumPy, SciPy and a C++ compiler. See docs/combined-upset.md.
  python3 scripts/combined_upset.py --check   only compare the solver with the two earlier scripts
  python3 scripts/combined_upset.py           about 30 minutes with two workers on a busy laptop
  python3 scripts/combined_upset.py --second  tests added after the first results, about 18 minutes more
"""
import os

# ruff: noqa: E402
for name in ("OPENBLAS_NUM_THREADS", "VECLIB_MAXIMUM_THREADS", "OMP_NUM_THREADS"):
    os.environ.setdefault(name, "1")
import argparse
import ctypes as ct
import json
import math
import subprocess
import tempfile
from multiprocessing import Pool
from pathlib import Path
from time import perf_counter
import numpy as np
from scipy.optimize import least_squares
from scipy.stats import qmc
import lift_history as lift
import pitch_model as pitch

OUT = lift.DATA / "combined-upset.json"
SIGMA = np.array(lift.SIGMA)
# --- Fixed before running ---------------------------------------------------
GUSTS = [-40, -30, -20, -15, -10, -5, 0, 5, 10, 20, 30, 40]  # change of vertical wind, m/s. Negative is sinking
SHAPES = ("sudden", "gradual")
START, GROW, HOLD = (-10.0, 15.0), (0.5, 15.0), (0.0, 25.0)   # s after the change begins, s to grow, s at full strength
TIMED = {"size": [-10, -20, -30], "start": [-5, 0, 5, 10], "length": {"short": (1, 3), "medium": (2, 8), "lasting": (5, 99)}}
MIXES = [-30, -20, -10, 0, 10, 20]  # made-up records, each with the change that fitted the real flight best beside that gust
RECORDS = 12                        # made-up records per mix and shape
NEVER = 64200.0
CLOSE = 4.0                         # misfit above the best. Two sigma for one quantity, if the chosen scales were the true errors
SEEDS, STARTS = (3, 11), 24

CODE = r"""
#include <algorithm>
#include <cmath>
#include <vector>
static const double G=9.80665,deg=180/M_PI;
static double at(double x,const double* X,const double* Y,int n){
  if(x<=X[0])return Y[0]; if(x>=X[n-1])return Y[n-1];
  const int k=std::upper_bound(X,X+n,x)-X-1; return Y[k]+(Y[k+1]-Y[k])/(X[k+1]-X[k])*(x-X[k]);
}
static double clip(double x){return std::min(1.,std::max(0.,x));}
// x: onset, size, duration, gust start after onset, gust size, growth, hold.
// The pitch model adds a second part of the change: size, start after onset, duration.
static double gust(double t,const double* x){
  const double s=t-x[0]-x[3]; return x[4]*clip(s/x[5])*(1-clip((s-x[5]-x[6])/x[5]));
}
struct Air{const double *h,*rho,*T;int n;};
// Speeds are through the air, so a change of tailwind alters them. That was left out until December 25, 2026.
static void pitching(const double* p,bool sudden,const double* times,const double* tail,int steps,double dt,const double* state,Air a,double* out){
  const double mass=p[0],chord=p[1],gyr=p[2],slope=p[3],stab=p[4],damp=p[5],thrust=p[6],glide=p[7],S=24.57; const double* x=p+11;
  double ux=state[0]-tail[0]+p[8],uz=state[2]+p[10],h=state[1]+p[9];
  const double q0=.5*at(h,a.h,a.rho,a.n)*(ux*ux+uz*uz),trim=mass*G/(q0*S),inertia=mass*gyr*gyr;
  double theta=std::atan2(uz,ux),rate=0;
  for(int k=0;k<steps;++k){
    const double t=times[k],change=sudden?(t>=x[0]?x[1]:0):x[1]*clip((t-x[0])/x[2])+x[7]*clip((t-x[0]-x[8])/x[9]);
    const double az=uz-gust(t,x),v=std::hypot(ux,az),fl=std::atan2(az,ux),al=theta-fl;
    const double q=.5*at(h,a.h,a.rho,a.n)*v*v,mach=v/std::sqrt(1.4*287.05*at(h,a.h,a.T,a.n));
    const double cl=trim+slope*al,r=cl/trim,cd=trim/glide*(.6+.4*r*r)*(1+8*std::max(mach-.8,0.)),F=q*S/mass;
    const double ax=F*(-cl*std::sin(fl)-cd*std::cos(fl))+thrust*G*std::cos(theta),ay=F*(cl*std::cos(fl)-cd*std::sin(fl))+thrust*G*std::sin(theta)-G;
    double* o=out+3*k;o[0]=h;o[1]=ux+tail[k];o[2]=uz;
    const double m=stab*al-stab*change/deg+damp*chord/(2*v)*rate;
    rate+=dt*q*S*chord*m/inertia;theta+=dt*rate;ux+=dt*ax-(k+1<steps?tail[k+1]-tail[k]:0);uz+=dt*ay;h+=dt*uz;
  }
}
// size here is the lift that remains, as a share of level flight. p[14] is the time to turn into the gust.
static void point(const double* p,bool sudden,const double* times,const double* tail,int steps,double dt,const double* state,Air a,double* out){
  const double c=p[0],thrust=p[1],glide=p[2],rise=p[3];const double* x=p+7;
  const double ux=state[0]-tail[0]+p[4],uz=state[2]+p[6];
  double v=std::hypot(ux,uz),gam=std::atan2(uz,ux),h=state[1]+p[5],w=0,g=0;
  for(int k=0;k<steps;++k){
    const double t=times[k],q=.5*at(h,a.h,a.rho,a.n)*v*v/1000,mach=v/std::sqrt(1.4*287.05*at(h,a.h,a.T,a.n));
    const double f=sudden?(t>=x[0]?1-std::exp(-(t-x[0])):0):clip((t-x[0])/x[2]);
    const double now=gust(t,x),dw=(now-w)/dt;w=now;
    g+=dt*(deg*dw/v*.23-g/p[14]);
    const double r=(c+(x[1]-c)*f)*(1+g),drag=(.6+.4*r*r)*(1+rise*std::max(mach-.8,0.))/glide*q/9,n=r*q/9;
    double* o=out+3*k;o[0]=h;o[1]=v*std::cos(gam)+tail[k];o[2]=v*std::sin(gam)+w;
    const double along=(k+1<steps?tail[k+1]-tail[k]:0)/dt;
    h+=o[2]*dt;const double turn=(G*(n-std::cos(gam))-dw*std::cos(gam)+along*std::sin(gam))/v;
    v+=dt*(G*(thrust-drag-std::sin(gam))-dw*std::sin(gam)-along*std::cos(gam));gam+=dt*turn;
  }
}
// One row of p per trial. With seen, out gets one scaled error per report and quantity. Without, the whole path.
extern "C" void run(int pitched,int sudden,const double* p,int n,int dims,const double* times,const double* tail,int steps,double dt,
                    const double* state,const double* H,const double* R,const double* T,int air,const double* reports,const double* seen,int count,const double* sigma,double* out){
  std::vector<double> path(3*steps);
  for(int i=0;i<n;++i){
    (pitched?pitching:point)(p+i*dims,sudden,times,tail,steps,dt,state,{H,R,T,air},path.data());
    if(!count){std::copy(path.begin(),path.end(),out+3L*steps*i);continue;}
    for(int k=0;k<count;++k){
      const double s=(reports[k]-times[0])/dt;const int j=std::min(int(s),steps-2);
      for(int c=0;c<3;++c)out[(long)i*3*count+3*k+c]=((path[3*j+c]*(1-s+j)+path[3*j+3+c]*(s-j))-seen[3*k+c])/sigma[c];
    }
  }
}
"""
LIBRARY = None


def library():
    global LIBRARY
    if LIBRARY is None:
        with tempfile.TemporaryDirectory() as d:
            source, built = Path(d) / "upset.cpp", Path(d) / "upset.so"
            source.write_text(CODE)
            subprocess.run(["c++", "-std=c++17", "-shared", "-fPIC", "-O3", str(source), "-o", str(built)], check=True)
            LIBRARY = ct.CDLL(str(built)).run
        q = ct.c_void_p
        LIBRARY.argtypes = [ct.c_int, ct.c_int, q, ct.c_int, ct.c_int, q, q, ct.c_int, ct.c_double, q, q, q, q, ct.c_int, q, q, ct.c_int, q, q]
        LIBRARY.restype = None
    return LIBRARY


class Flight:
    """One flight record, real or made up, seen by one of the two models."""

    def __init__(self, model, t, seen, state, profile):
        self.model, self.t, self.seen, self.state = model, np.ascontiguousarray(t, float), np.ascontiguousarray(seen, float), np.array(state, float)
        self.air = [np.ascontiguousarray(a, float) for a in profile]
        self.pitched = model == "pitch"
        self.dt = pitch.STEP if self.pitched else lift.STEP
        self.times = np.arange(lift.T0, lift.T1 + self.dt / 2, self.dt) if self.pitched else np.arange(lift.T0, lift.T1 + self.dt, self.dt)
        self.tail = np.array([w[0] * math.sin(lift.TRACK) + w[1] * math.cos(lift.TRACK) for w in map(lift.wind, self.times)])
        self.frame = list(pitch.AIRFRAME.values()) + pitch.STATE if self.pitched else lift.COMMON

    def call(self, p, shape, path=False):
        p = np.atleast_2d(p)
        if self.pitched and p.shape[1] == len(self.frame) + 7:
            p = np.column_stack([p, np.zeros((len(p), 2)), np.ones(len(p))])  # one part only
        p = np.ascontiguousarray(p, float)
        count = 0 if path else len(self.t)
        out = np.empty((len(p), len(self.times), 3) if path else (len(p), 3 * count))
        library()(self.pitched, shape == "sudden", p.ctypes.data, len(p), p.shape[1], self.times.ctypes.data, self.tail.ctypes.data, len(self.times), self.dt,
                  self.state.ctypes.data, *(a.ctypes.data for a in self.air), len(self.air[0]), self.t.ctypes.data, self.seen.ctypes.data, count,
                  SIGMA.ctypes.data, out.ctypes.data)
        return out

    def bounds(self, shape, gust, start=START, grow=GROW, hold=HOLD):
        """Limits for every value. A pair of equal numbers fixes one."""
        size = (-15.0, 5.0) if self.pitched else (-0.2, 1.5)
        onset = pitch.ONSET if self.pitched else lift.ONSET
        b = [*self.frame, onset, size, (1.0, 25.0), start, gust, grow, hold]
        return b if self.pitched else [*b, (0.7, 4.0)]

    def fit(self, shape, b, seeds=SEEDS, given=(), starts=STARTS):
        b = np.array([(v, v) if np.isscalar(v) else v for v in b], float)
        free = b[:, 1] > b[:, 0]
        if not self.pitched and b[len(self.frame) + 4].any() == False:  # noqa: E712
            free[-1] = False  # with no gust there is nothing to turn into
        if not b[len(self.frame) + 4].any():
            free[len(self.frame) + 3:len(self.frame) + 7] = False
        if shape == "sudden":
            free[len(self.frame) + 2] = False
        base = b[:, 0].copy()

        def full(x):
            p = np.repeat(base[None], len(x), 0)
            p[:, free] = x
            return p
        lo, hi = b[free, 0], b[free, 1]
        # A sudden change begins on a time step, so its start needs a wider difference.
        step = np.where(np.flatnonzero(free) == len(self.frame), 0.12, 1e-5 * (hi - lo))
        score = lambda x: (self.call(full(x), shape) ** 2).sum(1)  # noqa: E731

        def slopes(x):
            s = np.where(x + step > hi, -step, step)
            a = self.call(full(np.vstack([x, x + np.diag(s)])), shape)
            return ((a[1:] - a[0]) / s[:, None]).T
        ends = []
        for seed in seeds:
            # Many random starts, then a descent from the best ones and from any answers given.
            x = qmc.scale(qmc.Sobol(len(lo), seed=seed).random(4096), lo, hi)
            x = [*x[np.argsort(score(x))[:starts]], *(np.clip(p[free], lo, hi) for p in given)]
            runs = []
            for v in x:
                v = np.clip(v, lo + 1e-9 * (hi - lo), hi - 1e-9 * (hi - lo))
                z = least_squares(lambda x: self.call(full(x[None]), shape)[0], v, jac=slopes, bounds=(lo, hi), x_scale=hi - lo, max_nfev=80)
                runs.append((2 * z.cost, tuple(z.x)))
            ends.append(min(runs))
        best = min(ends)
        return best[0], full(np.array([best[1]]))[0], max(ends)[0] - best[0]


def real(model):
    noise = json.loads((lift.DATA / "lift-history.json").read_text())["noise"]
    d, state, profile = pitch.setup(lift.DATA / "a9ab17.json", noise)
    use = (d["t"] >= lift.T0) & (d["t"] <= lift.T1)
    return Flight(model, d["t"][use], np.stack([d["geo"][use], d["gs"][use], d["rate"][use]], 1), state, profile)


def pretend(flight, p, shape, seed):
    """The same reports from a known upset, with the delays and rounding used in lift_history.synthetic."""
    rng, path = np.random.default_rng(seed), flight.call(p, shape, path=True)[0]
    late = lambda: np.maximum(flight.t - rng.uniform(0, 0.45, len(flight.t)), lift.T0)  # noqa: E731
    unit = (7.62, lift.KNOT, 64 * lift.FT / 60)
    seen = np.stack([np.round(np.interp(late(), flight.times, path[:, k]) / u) * u for k, u in enumerate(unit)], 1)
    return Flight(flight.model, flight.t, seen, flight.state, flight.air)


def describe(flight, shape, r):
    score, p, spread = r
    x = p[len(flight.frame):]
    rms = np.sqrt((flight.call(p, shape)[0].reshape(-1, 3) ** 2).mean(0)) * SIGMA
    return {"misfit": round(score, 1), "spread": round(spread, 2), "rms": np.round(rms, 2).tolist(), "onset": round(x[0], 1), "change": round(x[1], 3),
            "seconds": None if shape == "sudden" else round(x[2], 1), "gust": round(x[4], 1), "start": round(x[3], 1), "grow": round(x[5], 1), "hold": round(x[6], 1)}


def sweep(job):
    model, shape, gust, start, length = job
    f = real(model)
    if shape == "gust alone":  # the change comes after the end, so only the gust acts
        b = f.bounds("gradual", float(gust), (lift.ONSET[0] - NEVER, lift.ONSET[1] - NEVER))
        k = len(f.frame)
        b[k:k + 3] = NEVER, 0.0, 1.0
        r = f.fit("gradual", b)
        return describe(f, shape, r) | {"model": model, "shape": shape, "gust": gust, "onset": None, "change": None, "seconds": None,
                                        "start": round(NEVER + r[1][k + 3], 1)}, r[1].tolist()
    b = f.bounds(shape, float(gust)) if start is None else f.bounds(shape, float(gust), float(start), *map(float, length))
    r = f.fit(shape, b)
    return describe(f, shape, r) | {"model": model, "shape": shape, "gust": gust}, r[1].tolist()


def recover(job):
    """Fit one made-up record with the gust free, with the true gust and with none."""
    model, shape, gust, p, seed = job
    f = pretend(real(model), np.array(p), shape, seed)
    out = {"model": model, "shape": shape, "gust": gust, "change": round(p[len(f.frame) + 1], 3)}
    for s in SHAPES:
        start = [np.array(p)] if s == shape else []
        none = f.fit(s, f.bounds(s, 0.0), SEEDS[:1], start, 12)
        true = f.fit(s, f.bounds(s, float(gust)), SEEDS[:1], start, 12)
        r = f.fit(s, f.bounds(s, (-40.0, 40.0)), SEEDS[:1], [none[1], true[1]], 12)
        out[s] = {k: v for k, v in describe(f, s, r).items() if k in ("misfit", "gust", "change")} | {"none": round(none[0], 1), "true": round(true[0], 1)}
    return out


def uneven(f, seeds=SEEDS, starts=STARTS):
    """A gradual change in two parts of any speed, and no gust. Added after the first results."""
    b = f.bounds("gradual", 0.0) + [(-15.0, 15.0), (0.0, 20.0), (1.0, 25.0)]
    return f.fit("gradual", b, seeds, (), starts)


def profile(job):
    """Misfit of one made-up record at every gust size, with no hint of the true answer. Added after the first results."""
    shape, gust, p, seed = job
    f = pretend(real("pitch"), np.array(p), shape, seed)
    row = [round(f.fit(shape, f.bounds(shape, float(g)), SEEDS[:1], (), 12)[0], 1) for g in GUSTS]
    return {"shape": shape, "gust": gust, "misfit": row, "two_part": round(uneven(f, SEEDS[:1], 12)[0], 1)}


def second(pool, note):
    f = real("pitch")
    r = uneven(f)
    x = r[1][len(f.frame):]
    two = describe(f, "gradual", r) | {"second": round(x[7], 2), "second_start": round(x[8], 1), "second_seconds": round(x[9], 1)}
    note("two-part change, no gust", two)
    truth = pool.map(sweep, [("pitch", s, g, None, None) for s in SHAPES for g in MIXES], 1)
    jobs = [(s, g, truth[i * len(MIXES) + j][1], 5000 + 100 * (i * len(MIXES) + j) + k) for i, s in enumerate(SHAPES) for j, g in enumerate(MIXES) for k in range(3)]
    rows = []
    for v in pool.imap(profile, jobs, 1):
        rows.append(v)
        note(v)
    return {"two_part": two, "gusts": GUSTS, "profile": rows}


def check():
    """The C++ equations against the two published scripts."""
    rng, worst = np.random.default_rng(1), {}
    p_flight, l_flight = real("pitch"), real("lift")
    n = 200
    draw = lambda b: np.column_stack([rng.uniform(*v, n) for v in b])  # noqa: E731
    f = p_flight
    air = tuple(f.air)
    for kind in ("step", "ramp", "step+gust-20", "gust+ramp"):
        a = draw(list(pitch.AIRFRAME.values()) + pitch.STATE + pitch.CASES[kind])
        _, want = pitch.simulate(a.T, kind, tuple(f.state), air)
        x = a[:, 11:]
        z = np.zeros(n)
        mine = {"step": (x[:, 0], x[:, 1], z + 1, z, z, z + 1, z), "ramp": (x[:, 0], x[:, 1] * x[:, 2] if kind == "ramp" else z, x[:, -1], z, z, z + 1, z),
                "step+gust-20": (x[:, 0], x[:, 1], z + 1, z, x[:, 2 % x.shape[1]], x[:, -1], z + 99),
                "gust+ramp": (x[:, 0], x[:, 1] * x[:, 2 % x.shape[1]], x[:, 2 % x.shape[1]], z, x[:, 3 % x.shape[1]], x[:, -1], z + 99)}[kind]
        got = f.call(np.column_stack([a[:, :11], *mine]), "sudden" if kind.startswith("step") else "gradual", path=True)
        worst[kind] = float(np.nanmax(np.abs(got - want[:, :3].transpose(2, 0, 1))))
    f = l_flight
    for kind in ("sudden", "progressive", "downdraft"):
        extra = lift.MODELS[kind] if kind != "downdraft" else [lift.ONSET, (0, 40), *lift.MODELS["downdraft"][2:]]
        a = draw(lift.COMMON + extra)
        _, want = lift.simulate(a.T, kind, tuple(f.state), air)
        x, z = a[:, 7:], np.zeros(n)
        mine = {"sudden": (x[:, 0], x[:, 1], z + 1, z, z, z + 1, z, z + 1), "progressive": (x[:, 0], x[:, -1], x[:, 1], z, z, z + 1, z, z + 1),
                "downdraft": (x[:, 0], a[:, 0], z + 1, z, -x[:, 1], x[:, 2 % x.shape[1]], z + 99, x[:, -1])}[kind]
        got = f.call(np.column_stack([a[:, :7], *mine]), "sudden" if kind == "sudden" else "gradual", path=True)
        worst["lift " + kind] = float(np.nanmax(np.abs(got - want.transpose(2, 0, 1))))
    print({k: f"{v:.1e}" for k, v in worst.items()}, flush=True)
    assert max(worst.values()) < 1e-6
    return max(worst.values())


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    parser.add_argument("--quick", action="store_true", help="two records per mix, for a trial")
    parser.add_argument("--second", action="store_true", help="only the tests added after the first results")
    parser.add_argument("--workers", type=int, default=2)
    parser.add_argument("--output", type=Path, default=OUT)
    args = parser.parse_args()
    began = perf_counter()
    worst = check()
    if args.check:
        return
    note = lambda *a: print(f"{perf_counter() - began:5.0f} s", *a, flush=True)  # noqa: E731
    if args.second:
        with Pool(args.workers) as pool:
            file = json.loads(args.output.read_text()) | second(pool, note)
        args.output.write_text(json.dumps(file, separators=(",", ":")) + "\n")
        note("done")
        return
    jobs = [(m, s, g, None, None) for m in ("pitch", "lift") for s in (*SHAPES, "gust alone") for g in GUSTS if g or s != "gust alone"]
    late = [("pitch", s, g, a, TIMED["length"][n]) for s in SHAPES for g in TIMED["size"] for n in TIMED["length"] for a in TIMED["start"]]
    names = [n for s in SHAPES for g in TIMED["size"] for n in TIMED["length"] for a in TIMED["start"]]
    with Pool(args.workers) as pool:
        rows = pool.map(sweep, jobs, 1)
        for r, _ in rows:
            note(r)
        best = {(r["model"], r["shape"], r["gust"]): p for r, p in rows}
        timed = [r | {"length": n} for (r, _), n in zip(pool.map(sweep, late, 1), names)]
        for r in timed:
            note({k: r[k] for k in ("shape", "gust", "length", "start", "misfit", "change")})
        made = [(m, s, g, best[m, s, g], 1000 * i + k) for i, (m, s, g) in enumerate((m, s, g) for m in ("pitch",) for s in SHAPES for g in MIXES)
                for k in range(2 if args.quick else RECORDS)]
        found = []
        for r in pool.imap(recover, made, 1):
            found.append(r)
            if len(found) % 16 == 0:
                note(len(found), "of", len(made))
    for s in SHAPES:
        for g in MIXES:
            v = [r for r in found if (r["shape"], r["gust"]) == (s, g)]
            note(s, g, "gust found", sorted(r[s]["gust"] for r in v), "true - free", np.round(np.sort([r[s]["true"] - r[s]["misfit"] for r in v]), 1).tolist(),
                 "none - free", np.round(np.sort([r[s]["none"] - r[s]["misfit"] for r in v]), 1).tolist())
    args.output.write_text(json.dumps({"interval": [lift.T0, lift.T1], "sigma": lift.SIGMA, "close": CLOSE, "reports": len(real("pitch").t), "solver_gap": worst,
                                       "sweep": [r for r, _ in rows], "timed": timed, "made_up": found}, separators=(",", ":")) + "\n")
    note("done")


if __name__ == "__main__":
    main()
