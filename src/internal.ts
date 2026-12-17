type Producer = () => object;
type NonPlain =
	| readonly unknown[]
	| ReadonlyMap<unknown, unknown>
	| ReadonlySet<unknown>
	| Date
	| RegExp
	| ((...args: never[]) => unknown);

type Invalid<R, Timing, Mode> =
	| (Timing extends "sync" ? Extract<R, PromiseLike<unknown>> : never)
	| Exclude<Awaited<R>, object>
	| (Mode extends "merge" ? Extract<Awaited<R>, NonPlain> : never);

export type Checked<
	F,
	Timing extends "sync" | "async",
	Mode extends "merge" | "labels"
> = F extends Producer
	? [Invalid<ReturnType<F>, Timing, Mode>] extends [never]
		? F
		: never
	: never;
type Simplify<T> = { [K in keyof T]: T[K] };

type Optional<T> = {
	[K in keyof T]-?: Record<never, never> extends Pick<T, K> ? K : never;
}[keyof T];

// An optional overwrite can leave an earlier required key in place.
type Merge<A, B> = A extends unknown
	? B extends unknown
		? Simplify<
				Omit<A, keyof B> &
					Omit<B, keyof A> & {
						[K in keyof A & keyof B as K extends Optional<A> &
							Optional<B>
							? never
							: K]: K extends Optional<B> ? A[K] | B[K] : B[K];
					} & {
						[K in keyof A & keyof B & Optional<A> & Optional<B>]?:
							| A[K]
							| B[K];
					}
			>
		: never
	: never;

type Keys<T> = T extends unknown ? keyof T : never;
type Value<T, K> = T extends unknown
	? K extends keyof T
		? T[K]
		: never
	: never;
type Dynamic<T> = { [K in Keys<T>]?: Value<T, K> };

type Fold<T extends readonly Producer[], A> = T extends readonly [
	infer F extends Producer,
	...infer Rest extends Producer[]
]
	? Fold<Rest, Merge<A, Awaited<ReturnType<F>>>>
	: T extends readonly []
		? A
		: Merge<A, Dynamic<Awaited<ReturnType<T[number]>>>>;

export type Accumulate<T extends readonly Producer[]> = T extends readonly []
	? Record<string, unknown>
	: Fold<T, Record<never, never>>;

export function enumerableKeys(value: object): PropertyKey[] {
	return Reflect.ownKeys(value).filter((key) =>
		Object.prototype.propertyIsEnumerable.call(value, key)
	);
}

export function merge(results: readonly object[]): object {
	const output = {};
	for (const source of results) {
		if (
			source === null ||
			typeof source !== "object" ||
			![Object.prototype, null].includes(Object.getPrototypeOf(source))
		) {
			throw new TypeError(
				"Expected a plain object from each merge callback"
			);
		}
		for (const key of enumerableKeys(source)) {
			Object.defineProperty(output, key, {
				value: Reflect.get(source, key),
				enumerable: true,
				writable: true,
				configurable: true
			});
		}
	}
	return output;
}
