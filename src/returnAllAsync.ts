import { merge, type Accumulate, type Checked } from "./internal";

export type AsyncFunctionArgs = readonly (() => object | Promise<object>)[];
export type AccumulateAwaitedReturnTypes<T extends AsyncFunctionArgs> =
	Accumulate<T>;

export async function returnAllAsync<
	T extends AsyncFunctionArgs & {
		[K in keyof T]: Checked<T[K], "async", "merge">;
	}
>(...args: T): Promise<AccumulateAwaitedReturnTypes<T>> {
	const results = await Promise.all(args.map(async (fn) => fn()));
	return merge(results) as AccumulateAwaitedReturnTypes<T>;
}
