import styles from "./Diagram.module.css";

// Hand-drawn style diagrams for the demo. Strokes with `draw` animate in
// like a pen; `fade` elements appear after. `--d` staggers each piece.
const d = (s) => ({ "--d": `${s}s` });

function Draw({ path, delay, dashed }) {
  return (
    <path
      className={`${styles.draw} ${dashed ? styles.dashed : ""}`}
      d={path}
      pathLength="1"
      style={d(delay)}
    />
  );
}

function Text({ x, y, delay, children, size = "md", anchor = "start", tone = "ink" }) {
  return (
    <text
      x={x}
      y={y}
      textAnchor={anchor}
      className={`${styles.fade} ${styles[size]} ${styles[tone]}`}
      style={d(delay)}
    >
      {children}
    </text>
  );
}

function HashDiagram() {
  return (
    <svg viewBox="0 0 440 350" role="img" aria-label="Signup hashes the password with a salt; login hashes the typed password and verifies against the stored hash.">
      <Text x={0} y={22} delay={0} size="lg">Store a hash, not the password.</Text>
      <Text x={0} y={58} delay={0.2} size="xs" tone="muted">Signup</Text>
      <Text x={0} y={84} delay={0.3}>Password</Text>
      <Text x={230} y={84} delay={0.4} tone="soft">Fresh salt</Text>
      <Draw path="M40 96 C 40 126, 90 136, 125 142" delay={0.6} />
      <Draw path="M270 96 C 270 126, 220 136, 185 142" delay={0.7} />
      <Text x={155} y={150} delay={1.1} anchor="middle">bcrypt</Text>
      <Draw path="M155 162 L155 188 M149 181 L155 189 L161 181" delay={1.3} />
      <Text x={155} y={210} delay={1.6} anchor="middle">Stored hash</Text>
      <Text x={155} y={227} delay={1.7} anchor="middle" size="xs" tone="muted">includes the salt + settings</Text>
      <Text x={0} y={266} delay={1.9} size="xs" tone="muted">Login</Text>
      <Text x={0} y={292} delay={2.0}>Typed password</Text>
      <Draw path="M40 302 L40 322 L150 322 M143 316 L151 322 L143 328" delay={2.2} />
      <Text x={158} y={327} delay={2.5}>Verify</Text>
      <Draw path="M228 206 C 280 214, 284 296, 214 316 M224 306 L213 317 L227 320" delay={2.6} />
      <Text x={158} y={344} delay={2.9} size="xs" tone="muted">library re-hashes and compares</Text>
    </svg>
  );
}

function TwoSumDiagram() {
  const nums = [2, 7, 11, 15];
  return (
    <svg viewBox="0 0 440 300" role="img" aria-label="Array 2, 7, 11, 15 with indices. At 7, the needed value 2 is found in a map of value to index.">
      <Text x={0} y={22} delay={0} size="lg">Remember where you saw each number.</Text>
      <Text x={0} y={58} delay={0.2} size="xs" tone="muted">nums</Text>
      <Text x={330} y={58} delay={0.2} size="xs" tone="muted">target = 9</Text>
      {nums.map((n, i) => (
        <g key={n}>
          <rect
            className={`${styles.draw} ${i === 1 ? styles.focus : ""}`}
            x={i * 62}
            y={70}
            width={52}
            height={40}
            rx={6}
            pathLength="1"
            style={d(0.3 + i * 0.12)}
          />
          <Text x={i * 62 + 26} y={96} delay={0.6 + i * 0.12} anchor="middle" size="mono">{n}</Text>
          <Text x={i * 62 + 26} y={128} delay={0.8 + i * 0.12} anchor="middle" size="xs" tone="muted">{i}</Text>
        </g>
      ))}
      <Draw path="M88 140 C 88 178, 140 194, 196 200 M188 194 L197 200 L189 206" delay={1.4} />
      <rect className={styles.draw} x={204} y={168} width={200} height={72} rx={8} pathLength="1" style={d(1.7)} />
      <Text x={218} y={190} delay={2.0} size="xs" tone="muted">seen: value → index</Text>
      <Text x={218} y={222} delay={2.2} size="mono">2 → 0</Text>
      <Text x={0} y={280} delay={2.6} tone="soft">at 7: need 9 − 7 = 2 … seen at index 0. So return?</Text>
    </svg>
  );
}

function RampDiagram() {
  return (
    <svg viewBox="0 0 440 300" role="img" aria-label="Block on an incline. Gravity mg splits into a part along the slope and a part into the ramp; the normal force N balances only the part into the ramp.">
      <Text x={0} y={22} delay={0} size="lg">Split mg along the slope.</Text>
      <Draw path="M20 270 L390 270 L390 110 Z" delay={0.2} />
      <Draw path="M70 270 A50 50 0 0 0 66 250" delay={0.7} />
      <Text x={78} y={264} delay={0.9} size="sm" tone="soft">θ</Text>
      <g transform="rotate(-23.4 205 190)">
        <rect className={styles.draw} x={180} y={140} width={50} height={50} rx={3} pathLength="1" style={d(0.8)} />
      </g>
      <Draw path="M195 167 L195 252 M189 245 L195 253 L201 245" delay={1.2} />
      <Text x={202} y={250} delay={1.5} size="sm">mg</Text>
      <Draw path="M195 167 L227 242" delay={1.7} dashed />
      <Text x={234} y={246} delay={2.0} size="sm" tone="accent">into ramp = ?</Text>
      <Draw path="M195 167 L162 181" delay={1.9} dashed />
      <Text x={88} y={176} delay={2.1} size="xs" tone="muted">along slope</Text>
      <Draw path="M195 167 L163 92 M161 102 L163 91 L171 99" delay={2.3} />
      <Text x={148} y={86} delay={2.6} size="sm">N</Text>
      <Text x={0} y={296} delay={2.9} tone="soft">friction = μ × (only the part pressing in)</Text>
    </svg>
  );
}

function CausationDiagram() {
  return (
    <svg viewBox="0 0 440 260" role="img" aria-label="Social media and loneliness: an arrow each way, plus a possible third factor driving both.">
      <Text x={0} y={22} delay={0} size="lg">Correlation runs both ways.</Text>
      <rect className={styles.draw} x={0} y={60} width={150} height={46} rx={10} pathLength="1" style={d(0.2)} />
      <Text x={75} y={88} delay={0.5} anchor="middle">Social media</Text>
      <rect className={styles.draw} x={270} y={60} width={150} height={46} rx={10} pathLength="1" style={d(0.3)} />
      <Text x={345} y={88} delay={0.6} anchor="middle">Loneliness</Text>
      <Draw path="M156 74 L264 74 M257 68 L265 74 L257 80" delay={0.9} />
      <Text x={210} y={64} delay={1.1} anchor="middle" size="xs" tone="muted">your claim</Text>
      <Draw path="M264 94 L156 94 M163 88 L155 94 L163 100" delay={1.4} dashed />
      <Text x={210} y={116} delay={1.7} anchor="middle" size="xs" tone="accent">or the reverse?</Text>
      <rect className={`${styles.draw} ${styles.dashed}`} x={135} y={170} width={150} height={46} rx={10} pathLength="1" style={d(2.0)} />
      <Text x={210} y={198} delay={2.3} anchor="middle">Something else?</Text>
      <Draw path="M150 172 L90 112" delay={2.4} dashed />
      <Text x={210} y={240} delay={2.6} anchor="middle" size="xs" tone="muted">sleep, stress, school</Text>
      <Draw path="M270 172 L330 112" delay={2.5} dashed />
    </svg>
  );
}

const DIAGRAMS = {
  hash: HashDiagram,
  twoSum: TwoSumDiagram,
  ramp: RampDiagram,
  causation: CausationDiagram,
};

export default function Diagram({ kind, play }) {
  const Component = DIAGRAMS[kind];
  return (
    <div className={`${styles.diagram} ${play ? styles.play : ""}`}>
      <Component />
    </div>
  );
}
