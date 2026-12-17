import { enumerableKeys, type Checked } from "./internal";

export type LabeledSyncFunctions = Record<PropertyKey, () => object>;
export type LabeledReturnTypes<T extends LabeledSyncFunctions> = {
	[K in keyof T]: ReturnType<T[K]>;
};

export function returnAllWithLabels<
	T extends LabeledSyncFunctions & {
		[K in keyof T]: Checked<T[K], "sync", "labels">;
	}
>(args: T): LabeledReturnTypes<T> {
	const entries = enumerableKeys(args).map((key) => {
		const fn = args[key]!;
		return [key, fn()] as const;
	});
	return Object.fromEntries(entries) as LabeledReturnTypes<T>;
}
