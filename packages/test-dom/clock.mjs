/** A story's `beforeEach`: the clock reads `instant` and runs on from there. */
export const clockAt = (instant) => () => {
	const Real = Date;
	const ahead = Real.parse(instant) - Real.now();
	class Clock extends Real {
		constructor(...parts) {
			super(...(parts.length === 0 ? [Clock.now()] : parts));
		}
		static now() {
			return Real.now() + ahead;
		}
		static [Symbol.hasInstance](value) {
			return value instanceof Real;
		}
	}
	globalThis.Date = Clock;
	return () => {
		globalThis.Date = Real;
	};
};
