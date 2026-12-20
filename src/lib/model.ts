// Rechenmodell: gemeinsame Stunden pro Tag von Elternteil und Kind, abhängig vom Alter des Kindes.
// Die Stützpunkte sind grobe Schätzwerte (keine amtliche Statistik) und lassen sich hier leicht anpassen.

/** [Alter des Kindes, gemeinsame Stunden pro Tag] solange das Kind zu Hause wohnt */
const HOME_CURVE: [number, number][] = [
	[0, 7.5],
	[1, 7.5],
	[1.6, 6.2], // Kita
	[5.8, 6.2],
	[6.4, 5.3], // Schule
	[10, 5.3],
	[12, 4.3],
	[13, 3.8],
	[14.5, 2.9],
	[16, 2.7],
	[17, 2.2],
	[18, 1.9],
	[120, 1.9]
];

/** [Alter, fernere Lebenserwartung in Jahren] – gerundete Näherung, beide Geschlechter gemittelt */
const REMAINING_LIFE: [number, number][] = [
	[0, 81],
	[20, 61.5],
	[40, 42],
	[60, 23.5],
	[70, 15.5],
	[80, 8.8],
	[90, 4.2],
	[100, 2.1],
	[115, 1]
];

function interpolate(table: [number, number][], x: number): number {
	if (x <= table[0][0]) return table[0][1];
	for (let i = 1; i < table.length; i++) {
		const [x1, y1] = table[i];
		if (x <= x1) {
			const [x0, y0] = table[i - 1];
			return y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
		}
	}
	return table[table.length - 1][1];
}

/** Statistisch erwartetes Sterbealter für jemanden, der heute `age` Jahre alt ist */
export function expectedDeathAge(age: number): number {
	return Math.round(age + interpolate(REMAINING_LIFE, Math.max(0, age)));
}

export interface Settings {
	/** gemeinsame Stunden pro Woche nach dem Auszug */
	hoursPerWeek: number;
	/** Alter des Kindes beim Auszug */
	moveOutAge: number;
	/** Sterbealter des Elternteils; null = statistische Schätzung */
	parentDeathAge: number | null;
}

export const DEFAULTS: Settings = { hoursPerWeek: 4, moveOutAge: 23, parentDeathAge: null };

export function hoursPerDay(childAge: number, s: Settings): number {
	const after = s.hoursPerWeek / 7;
	if (childAge >= s.moveOutAge) return after;
	const fadeStart = s.moveOutAge - 1;
	if (childAge <= fadeStart) return interpolate(HOME_CURVE, childAge);
	const before = interpolate(HOME_CURVE, fadeStart);
	return before + (after - before) * (childAge - fadeStart);
}

export interface Result {
	childAge: number;
	parentAge: number;
	parentDeathAge: number;
	/** Alter des Kindes am Ende der gemeinsamen Zeit */
	endAge: number;
	pastHours: number;
	remainingHours: number;
	pastShare: number;
	points: { age: number; hours: number }[];
}

const STEP = 0.05;

export function calculate(
	parentBirth: number,
	childBirth: number,
	year: number,
	s: Settings
): Result {
	const childAge = Math.max(0, year - childBirth);
	const parentAge = year - parentBirth;
	const parentDeathAge = Math.max(s.parentDeathAge ?? expectedDeathAge(parentAge), parentAge + 1);
	const endAge = parentBirth + parentDeathAge - childBirth;

	const points: Result['points'] = [];
	let pastHours = 0;
	let remainingHours = 0;
	const n = Math.round(endAge / STEP);
	for (let i = 0; i <= n; i++) {
		const age = i * STEP;
		const hours = hoursPerDay(age, s);
		points.push({ age, hours });
		if (i < n) {
			const h = hoursPerDay(age + STEP / 2, s) * 365.25 * STEP;
			if (age + STEP / 2 < childAge) pastHours += h;
			else remainingHours += h;
		}
	}
	const total = pastHours + remainingHours;
	return {
		childAge,
		parentAge,
		parentDeathAge,
		endAge,
		pastHours,
		remainingHours,
		pastShare: total > 0 ? pastHours / total : 0,
		points
	};
}
