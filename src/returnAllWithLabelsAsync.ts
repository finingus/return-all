import { enumerableKeys, type Checked } from "./internal";

export type LabeledAsyncFunctions = Record<
	PropertyKey,
	() => object | Promise<object>
>;
export type LabeledAwaitedReturnTypes<T extends LabeledAsyncFunctions> = {
	[K in keyof T]: Awaited<ReturnType<T[K]>>;
};

export async function returnAllWithLabelsAsync<
	T extends LabeledAsyncFunctions & {
		[K in keyof T]: Checked<T[K], "async", "labels">;
	}
>(args: T): Promise<LabeledAwaitedReturnTypes<T>> {
	const entries = enumerableKeys(args).map(async (key) => {
		const fn = args[key]!;
		return [key, await fn()] as const;
	});
	return Object.fromEntries(
		await Promise.all(entries)
	) as LabeledAwaitedReturnTypes<T>;
}
