// Free rotation and fall of a thin rigid section. See docs/section-fall.md.
// Axes on the section: x to the leading edge, y outboard, z normal. SI units throughout.
#include <algorithm>
#include <cmath>
#include <thread>
#include <vector>
using std::hypot;
static const double PI = 3.14159265358979, G = 9.80665;
static double air(double h) { return 1.225 * std::pow(std::max(0.05, 1 - 2.25577e-5 * std::max(0., h)), 4.2559); }
struct Body {
    // mass, area, chord, span, balance point ahead and outboard of the centroid, inertia about it,
    // edge-on drag, set angle, pitch and roll moments from bent skin, lag, stall shift, pressure-point scale, share of separated damping,
    // lift from spin, and the spin drive with its tip speed for a long plate
    double m, A, c, b, dx, dy, Ixx, Iyy, Ixy, cd0, eps, cm0, cl0, lag, shift, cp, damp, spin, drive, tip;
};
struct Load { double F[3], M[3], alpha; };

// Steady normal force follows Richards (2010): slope 2 pi/(1+2/(0.6 AR)), quarter-chord loading at
// small angles, 1.17-1.25 face-on. A vortex term adds lift on short plates before the stall.
static Load loads(const Body &k, const double *V, const double *w, double rho) {
    double u = V[0] + k.dy * w[2], v = V[1] - k.dx * w[2];
    double n = V[2] - (w[0] * k.dy - w[1] * k.dx);  // at the centroid
    double p = hypot(u, v) + 1e-9, tx = u / p, ty = v / p;
    double W = k.b * std::abs(tx) + k.c * std::abs(ty), L = k.A / W, AR = W * W / k.A;
    double g = w[0] * ty - w[1] * tx, h = w[0] * tx + w[1] * ty;
    double set = p * std::tan(k.eps) * tx;
    double z = n - 0.25 * L * g + set, U = hypot(p, z), a = std::atan2(std::abs(z), p), sg = z < 0 ? -1 : 1;
    double sa = std::sin(a), ca = std::cos(a), slope = 2 * PI / (1 + 2 / (0.6 * AR));
    double rate = std::clamp(-g * sg * L / (2 * U + 1e-9), -0.5, 0.5);
    double stall = (12 + 25 * std::min(1., 1 / AR) + k.shift) * PI / 180 + k.lag * rate;
    double on = 1 / (1 + std::exp((a - stall) / (3 * PI / 180)));
    double face = 1.15 + 0.025 * AR;
    double cn = on * (slope * sa * ca + PI * std::min(1., 1 / AR) * sa * sa * ca) + (1 - on) * face * sa / (0.3 + 0.7 * sa);
    // The pressure point follows the angle late, by `lag` half-lengths of travel. That feeds rotation.
    double past = a - k.lag * rate;
    double at = k.cp * L * 0.25 * (on + (1 - on) * std::clamp(1 - 2 * past / PI, -1., 1.));
    double q = 0.5 * rho * U * U * k.A, N = -sg * q * cn;
    double f = -0.5 * rho * U * k.A * k.cd0;
    Load o;
    o.F[0] = f * u; o.F[1] = f * v; o.F[2] = N; o.alpha = a;
    double rx = at * tx - k.dx, ry = at * ty - k.dy;
    // Moments: normal force at the pressure point, friction at the centroid, and rotation.
    double Mx = ry * N, My = -rx * N, Mz = -k.dx * o.F[1] + k.dy * o.F[0];
    double pitch = -(slope / 32) * rho * U * k.A * L * L * g * on
                 - (1 - on) * 0.5 * k.damp * rho * face * k.A * L * L * (std::abs(n) * g / 6 + L * std::abs(g) * g / 32);
    double roll = -0.5 * rho * U * k.A * W * W / 12 * h * (on * 0.7 * slope + (1 - on) * 2 * face * sa)
                - (1 - on) * 0.5 * rho * face * k.A * W * W * W * std::abs(h) * h / 32;
    // g acts about (ty,-tx) and h about (tx,ty).
    Mx += pitch * ty + roll * tx; My += -pitch * tx + roll * ty;
    double dyn = 0.5 * rho * p * p * k.A;
    My += -k.cm0 * dyn * k.c * std::abs(tx) * tx; Mx += k.cl0 * dyn * k.b * std::abs(tx) * tx;
    Mz += -0.5 * rho * U * k.A * (k.cd0 + 0.02) * w[2] * (k.b * k.b + k.c * k.c) / 6;
    // A spinning plate carries circulation, so it makes lift at right angles to its path (Andersen et al. 2005).
    double s = (1 - on) * k.spin * 0.5 * rho * k.A * L;
    o.F[0] += s * w[1] * V[2]; o.F[1] += -s * w[0] * V[2]; o.F[2] += s * (w[0] * v - w[1] * u);
    // Separated flow drives the spin toward a steady tip speed, slower for short plates.
    double S = std::abs(g) * L / (2 * U) / (k.tip * AR / (AR + 1));
    double push = (1 - on) * k.drive * 0.5 * rho * U * U * k.A * L * S * (1 - S) * (g < 0 ? -1 : 1);
    Mx += push * ty; My += -push * tx;
    o.M[0] = Mx; o.M[1] = My; o.M[2] = Mz;
    return o;
}
// y: position 3, velocity 3 (ground axes), quaternion 4, spin 3 (section axes)
static double slope(const Body &k, const double *y, double *d, double fixed) {
    double a = y[6], b = y[7], c = y[8], e = y[9];
    double R[9] = {1 - 2 * (c * c + e * e), 2 * (b * c - a * e), 2 * (b * e + a * c), 2 * (b * c + a * e), 1 - 2 * (b * b + e * e),
                   2 * (c * e - a * b), 2 * (b * e - a * c), 2 * (c * e + a * b), 1 - 2 * (b * b + c * c)};
    double V[3];
    for (int i = 0; i < 3; i++) V[i] = R[i] * y[3] + R[3 + i] * y[4] + R[6 + i] * y[5];
    const double *w = y + 10;
    Load l = loads(k, V, w, fixed > 0 ? fixed : air(y[2]));
    for (int i = 0; i < 3; i++) d[i] = y[3 + i], d[3 + i] = (R[3 * i] * l.F[0] + R[3 * i + 1] * l.F[1] + R[3 * i + 2] * l.F[2]) / k.m;
    d[5] -= G;
    d[6] = -.5 * (b * w[0] + c * w[1] + e * w[2]); d[7] = .5 * (a * w[0] + c * w[2] - e * w[1]);
    d[8] = .5 * (a * w[1] + e * w[0] - b * w[2]); d[9] = .5 * (a * w[2] + b * w[1] - c * w[0]);
    double Izz = k.Ixx + k.Iyy;
    double H[3] = {k.Ixx * w[0] + k.Ixy * w[1], k.Ixy * w[0] + k.Iyy * w[1], Izz * w[2]};
    double T[3] = {l.M[0] - (w[1] * H[2] - w[2] * H[1]), l.M[1] - (w[2] * H[0] - w[0] * H[2]), l.M[2] - (w[0] * H[1] - w[1] * H[0])};
    double D = k.Ixx * k.Iyy - k.Ixy * k.Ixy;
    d[10] = (k.Iyy * T[0] - k.Ixy * T[1]) / D; d[11] = (k.Ixx * T[1] - k.Ixy * T[0]) / D; d[12] = T[2] / Izz;
    return l.alpha;
}
extern "C" void loads_at(const double *body, const double *V, const double *w, double rho, double *out) {
    Load l = loads(*reinterpret_cast<const Body *>(body), V, w, rho);
    for (int i = 0; i < 3; i++) out[i] = l.F[i], out[3 + i] = l.M[i];
    out[6] = l.alpha;
}
// out: fall time, east, north, then means over the last third of the fall: sink, density-weighted
// sink squared, level drift speed, share of time under 20 degrees, spin, and the height at first settling
extern "C" void fall(const double *body, const double *start, int n, double fine, double limit, double fixed, double *out) {
    auto work = [&](int first, int step) {
        for (int j = first; j < n; j += step) {
            Body k = reinterpret_cast<const Body *>(body)[j];
            double y[13];
            std::copy(start + 13 * j, start + 13 * j + 13, y);
            double t = 0, top = y[2], sum[8] = {}, x0 = 0, y0 = 0, z0 = 0;
            bool late = false;
            while (y[2] > 0 && t < limit) {
                double U = std::sqrt(y[3] * y[3] + y[4] * y[4] + y[5] * y[5]);
                double w = std::sqrt(y[10] * y[10] + y[11] * y[11] + y[12] * y[12]);
                double dt = fine * std::min({0.004, 0.08 / (w + 1), 0.12 * std::min(k.c, k.b) / (U + 1)});
                double a[13], b[13], c[13], d[13], z[13];
                double al = slope(k, y, a, fixed);
                for (int i = 0; i < 13; i++) z[i] = y[i] + dt / 2 * a[i];
                slope(k, z, b, fixed);
                for (int i = 0; i < 13; i++) z[i] = y[i] + dt / 2 * b[i];
                slope(k, z, c, fixed);
                for (int i = 0; i < 13; i++) z[i] = y[i] + dt * c[i];
                slope(k, z, d, fixed);
                bool now = fixed > 0 ? t > limit * 2 / 3 : y[2] < top / 2;
                if (now && !late) late = true, x0 = y[0], y0 = y[1], z0 = t;
                if (late) {
                    double r = fixed > 0 ? fixed : air(y[2]);
                    sum[0] += dt; sum[1] += -y[5] * dt; sum[2] += std::sqrt(r / 1.225) * -y[5] * dt;
                    sum[3] += dt * (al < 20 * PI / 180); sum[4] += dt * std::abs(y[11]);
                    sum[5] += dt * w; sum[6] += dt * U;
                }
                for (int i = 0; i < 13; i++) y[i] += dt / 6 * (a[i] + 2 * b[i] + 2 * c[i] + d[i]);
                double q = std::sqrt(y[6] * y[6] + y[7] * y[7] + y[8] * y[8] + y[9] * y[9]);
                for (int i = 6; i < 10; i++) y[i] /= q;
                t += dt;
                if (!(std::abs(y[10]) < 1e5)) { t = NAN; break; }
            }
            double *o = out + 10 * j, s = std::max(sum[0], 1e-9);
            o[0] = t; o[1] = y[0]; o[2] = y[1]; o[3] = sum[1] / s; o[4] = sum[2] / s;
            o[5] = hypot(y[0] - x0, y[1] - y0) / std::max(t - z0, 1e-9); o[6] = sum[3] / s; o[7] = sum[4] / s; o[8] = sum[5] / s; o[9] = sum[6] / s;
        }
    };
    int m = std::min(8u, std::max(1u, std::thread::hardware_concurrency() - 2));
    std::vector<std::thread> v;
    for (int i = 0; i < m; i++) v.emplace_back(work, i, m);
    for (auto &q : v) q.join();
}
// Landing time and distance of a plain drag body from the same start.
extern "C" void plain(const double *beta, const double *start, int n, double *out) {
    int m = std::min(8u, std::max(1u, std::thread::hardware_concurrency() - 2));
    std::vector<std::thread> pool;
    for (int first = 0; first < m; first++) pool.emplace_back([=] { for (int j = first; j < n; j += m) {
        const double *s = start + 13 * j;
        double x = s[0], y = s[1], z = s[2], u = s[3], v = s[4], w = s[5], t = 0;
        while (z > 0) {
            double U = std::sqrt(u * u + v * v + w * w), a = 0.5 * air(z) * U / beta[j], dt = std::min(0.05, 0.05 / (a + 1e-6));
            double um = u - dt / 2 * a * u, vm = v - dt / 2 * a * v, wm = w - dt / 2 * (a * w + G), Um = std::sqrt(um * um + vm * vm + wm * wm);
            a = 0.5 * air(z + dt / 2 * w) * Um / beta[j];
            x += dt * um; y += dt * vm; z += dt * wm; u -= dt * a * um; v -= dt * a * vm; w -= dt * (a * wm + G); t += dt;
        }
        out[3 * j] = t; out[3 * j + 1] = x; out[3 * j + 2] = y;
    } });
    for (auto &q : pool) q.join();
}
