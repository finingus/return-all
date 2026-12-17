import { expect, expectTypeOf, it } from "vitest";
import {
	returnAll,
	returnAllAsync,
	returnAllWithLabels,
	returnAllWithLabelsAsync
} from "../index";

it("replaces nested objects and preserves unrelated keys", async () => {
	const source = { user: { name: "Ana" }, active: true, id: 1 };
	const last = { id: "B", user: { age: 30 } };
	const result = returnAll(
		() => source,
		() => last
	);
	const asyncResult = await returnAllAsync(
		async () => {
			await Promise.resolve();
			return source;
		},
		() => last
	);
	expectTypeOf(result).toEqualTypeOf<{
		id: string;
		user: { age: number };
		active: boolean;
	}>();
	expectTypeOf(asyncResult).toEqualTypeOf(result);
	expect(result).toEqual({ ...last, active: true });
	expect(asyncResult).toEqual(result);
	expect(source.user.name).toBe("Ana");
	// @ts-expect-error overwritten property
	expect(result.user.name).toBeUndefined();
	// @ts-expect-error no implicit string index
	expect(result.typo).toBeUndefined();
});

it("accounts for optional overwrites and dynamic arrays", () => {
	const maybe = (): { id?: string; other?: number } => ({});
	const result = returnAll(() => ({ id: 1 }), maybe);
	expectTypeOf(result.id).toEqualTypeOf<number | string | undefined>();
	expect(result.id).toBe(1);
	const dynamic: Array<() => { id: number }> = [];
	expectTypeOf(returnAll(...dynamic)).toEqualTypeOf<{ id?: number }>();
	expectTypeOf(returnAll(maybe, maybe)).toEqualTypeOf<{
		id?: string;
		other?: number;
	}>();
});

it("observes all rejections even when a callback throws synchronously", async () => {
	let ran = false;
	await expect(
		returnAllAsync(
			async () => {
				throw new Error("early");
			},
			(): object => {
				throw new Error("sync");
			},
			() => {
				ran = true;
				return {};
			}
		)
	).rejects.toThrow();
	expect(ran).toBe(true);
	await expect(
		returnAllAsync(async () => {
			throw new Error("test");
		})
	).rejects.toThrow("test");
});

it("copies own enumerable keys without invoking prototype setters", async () => {
	const key = Symbol();
	const source = { ["__proto__"]: { marker: true }, [key]: 42 };
	Object.defineProperty(source, "hidden", { value: true });
	for (const result of [
		returnAll(() => source),
		await returnAllAsync(() => source)
	]) {
		expect(Object.getPrototypeOf(result)).toBe(Object.prototype);
		expect(Object.hasOwn(result, "__proto__")).toBe(true);
		expect(result[key]).toBe(42);
		expect(Object.hasOwn(result, "hidden")).toBe(false);
	}
});

it("evaluates symbol labels once and preserves class instances", async () => {
	const key = Symbol();
	let calls = 0;
	const labels = { [key]: (): Date => new Date(++calls) };
	expect(returnAllWithLabels(labels)[key].getTime()).toBe(1);
	expect((await returnAllWithLabelsAsync(labels))[key].getTime()).toBe(2);
});

it("rejects unsupported merge sources", async () => {
	class Item {
		value = 1;
	}
	expect(() => returnAll(() => new Item())).toThrow(TypeError);
	// @ts-expect-error arrays lose their methods
	expect(() => returnAll(() => [1])).toThrow(TypeError);
	// @ts-expect-error dates are not plain objects
	await expect(returnAllAsync(() => new Date())).rejects.toThrow(TypeError);
	// @ts-expect-error primitive promise results cannot be merged
	await expect(returnAllAsync(async () => 42)).rejects.toThrow(TypeError);
	// @ts-expect-error labeled callbacks also promise objects
	void returnAllWithLabelsAsync({ a: async () => 42 });
});
