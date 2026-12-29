import type { CSSProperties } from "react";

/**
 * Drawing sizes in the logo's own units, so every rat comes out with the same size head. `sit` is
 * the logo; the rest live in `public/brand/rats/`. `faces` is which way the head points as drawn.
 */
const POSES = {
  sit: { src: "/brand/rat.svg", width: 293, height: 252, faces: "right" },
  stand: { src: "/brand/rats/stand.svg", width: 254, height: 304, faces: "left" },
  look: { src: "/brand/rats/look.svg", width: 231, height: 288, faces: "left" },
  creep: { src: "/brand/rats/creep.svg", width: 372, height: 229, faces: "left" },
  sniff: { src: "/brand/rats/sniff.svg", width: 359, height: 195, faces: "right" },
  run: { src: "/brand/rats/run.svg", width: 452, height: 167, faces: "left" },
  sleep: { src: "/brand/rats/sleep.svg", width: 307, height: 173, faces: "right" },
} as const;

const LOGO_HEIGHT = POSES.sit.height;

export type RatPose = keyof typeof POSES;

/** Poses that fill a poster-shaped box well. */
const POSTER_POSES: RatPose[] = ["stand", "creep", "look", "sniff"];

/** Steady pose for a name, so a title always gets the same rat. */
export function ratPoseFor(name: string): RatPose {
  let sum = 0;
  for (const char of name) sum += char.codePointAt(0) ?? 0;
  return POSTER_POSES[sum % POSTER_POSES.length];
}

/**
 * The WhereRat rat, in brand orange. Use it wherever the site itself is speaking (heroes, empty
 * states, error pages); rodent emoji are only for picking or labelling a kind of rodent. The
 * default pose is the logo, which belongs to the masthead: pick another pose elsewhere.
 *
 * `size` is the height in pixels the *logo* would have; other poses scale to match it, so two
 * rats with the same `size` look like the same animal. `[--wr-brand-mark:…]` recolors it.
 */
export function RatMark({
  pose = "sit",
  size = 48,
  facing,
  className = "",
}: {
  pose?: RatPose;
  size?: number;
  facing?: "left" | "right";
  className?: string;
}) {
  const { src, width, height, faces } = POSES[pose];
  const scale = size / LOGO_HEIGHT;
  const style: CSSProperties = {
    width: Math.round(width * scale * 10) / 10,
    height: Math.round(height * scale * 10) / 10,
    maskImage: `url("${src}")`,
    WebkitMaskImage: `url("${src}")`,
    transform: facing && facing !== faces ? "scaleX(-1)" : undefined,
  };
  return <span aria-hidden className={`wr-brand-mark block shrink-0 ${className}`} style={style} />;
}
