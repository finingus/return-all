import { merge, type Accumulate, type Checked } from "./internal";

export type SyncFunctionArgs = readonly (() => object)[];
export type AccumulateReturnTypes<T extends SyncFunctionArgs> = Accumulate<T>;

export function returnAll<
	T extends SyncFunctionArgs & {
		[K in keyof T]: Checked<T[K], "sync", "merge">;
	}
>(...args: T): AccumulateReturnTypes<T> {
	const results = args.map((fn) => fn());
	return merge(results) as AccumulateReturnTypes<T>;
}
