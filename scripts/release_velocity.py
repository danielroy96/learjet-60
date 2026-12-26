"""Rebuild a separated library of fall responses for the time-alignment test.

LJ_CACHE must contain the published atmospheric volume, launch table and
alternate forecast. The original response grids are never overwritten.
  python scripts/release_velocity.py --baseline
  python scripts/release_velocity.py --adjusted
See docs/elevator-order.md.
"""
import argparse
import json
import os
from pathlib import Path
from shutil import copyfile
from time import perf_counter

DATA = Path("public/data")
FILES = ("lj-atmosphere", "lj-launches", "lj-forecast17.npy")
LIBRARIES = ("shared-responses", "shared-glides", "shared-both", "shared-stall")


def workspace(adjusted, prepare=False):
    """Select before importing any solver, which reads LJ_CACHE at import."""
    original = Path(os.environ.get("LJ_CACHE", ".cache"))
    folder = original / ("release-aligned" if adjusted else "release-control")
    if prepare:
        folder.mkdir(parents=True, exist_ok=True)
        (folder / "complete.json").unlink(missing_ok=True)
        for name in FILES:
            copyfile(original / name, folder / name)
    os.environ["LJ_CACHE"] = str(folder)
    return original, folder


def lead(adjusted):
    d = json.loads((DATA / "velocity-timing.json").read_text())
    return d["windows"]["3"]["fit"]["trace"]["used_s"] if adjusted else 0.


def prepare(adjusted):
    original, folder = workspace(adjusted, prepare=True)
    import numpy as np
    import shared_release as S
    import shared_glide as G
    import stall_drag as D
    import release_spread as X
    from local_air import releases

    start = perf_counter()
    dt = lead(adjusted)
    assert S.CACHE == G.CACHE == folder
    a = releases(S.TIMES)
    b = releases(S.TIMES, velocity_lead=dt)
    fixed = [0, 1, 2, 3, 6]
    np.testing.assert_array_equal(a[:, fixed], b[:, fixed])
    np.testing.assert_array_equal(a[-1], b[-1])
    np.testing.assert_allclose(b[:, 4:6], releases(np.minimum(S.TIMES + dt, S.TIMES[-1]))[:, 4:6])
    diff = np.linalg.norm(b[:, 4:6] - a[:, 4:6], axis=1)
    relative = {"lead_s": dt, "grid_points": len(diff),
                "velocity_difference_m_s": np.round(np.percentile(diff, [50, 95, 100]), 4).tolist()}
    print("Horizontal velocity", relative, flush=True)
    r = S.responses(velocity_lead=dt)
    np.savez(folder / "shared-responses.npz", **{k: v for k, v in r.items() if k != "straight"})
    print("Drag", round(perf_counter() - start), flush=True)
    G.prepare(velocity_lead=dt)
    print("Straight glide", round(perf_counter() - start), flush=True)
    G.prepare_both(X.TILT, velocity_lead=dt)
    print("Variable lift and direction", round(perf_counter() - start), flush=True)
    D.prepare(velocity_lead=dt)
    print("Variable drag", round(perf_counter() - start), flush=True)
    for lib in LIBRARIES:
        with np.load(folder / (lib + ".npz")) as new, np.load(original / (lib + ".npz")) as ref:
            k = "base" if lib == "shared-responses" else "land"
            ds = np.linalg.norm(new[k] - ref[k], axis=-1)
            # Keep a count of non-overlap. Do not treat absent landings as zero.
            relative[lib] = {"common": int(np.isfinite(ds).sum()),
                             "changed_coverage": int(np.sum(np.isfinite(new[k][..., 0]) != np.isfinite(ref[k][..., 0]))),
                             "distance_m": np.nanpercentile(ds, [50, 95, 99]).round(3).tolist()}
            if not adjusted:
                assert set(new.files) == set(ref.files)
                for name in new.files:
                    np.testing.assert_allclose(new[name], ref[name], rtol=2e-6, atol=1e-4, err_msg=f"{lib}/{name}")
            print(lib, relative[lib], flush=True)
    (folder / "complete.json").write_text(json.dumps(relative, allow_nan=False) + "\n")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--baseline", action="store_true")
    mode.add_argument("--adjusted", action="store_true")
    prepare(parser.parse_args().adjusted)
