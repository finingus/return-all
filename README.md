# return-all

Merge the return values of multiple functions into a single fully-typed object.

## Installation

```sh
npm install return-all
```

## Usage

### `returnAll`

Calls each function in order and shallowly copies its own enumerable properties into a new object. Later values replace earlier ones, including entire nested objects.

```ts
import { returnAll } from "return-all";

const result = returnAll(
	() => ({ name: "Alice" }),
	() => ({ age: 30 })
);

// result: { name: string, age: number }
console.log(result.name); // 'Alice'
console.log(result.age); // 30
```

### `returnAllAsync`

Starts every callback even if one throws synchronously. Results are merged in argument order, regardless of completion order. If a callback fails, the promise rejects. Other callbacks are not cancelled.

```ts
import { returnAllAsync } from "return-all";

const result = await returnAllAsync(
	async () => ({ user: await fetchUser() }),
	async () => ({ settings: await fetchSettings() })
);

// result: { user: User, settings: Settings }
```

### `returnAllWithLabels`

Like `returnAll` but each function is assigned a named label. Results are scoped to their label without merging their properties.

```ts
import { returnAllWithLabels } from "return-all";

const { user, settings } = returnAllWithLabels({
	user: () => getUser(),
	settings: () => getSettings()
});

// user: ReturnType<typeof getUser>
// settings: ReturnType<typeof getSettings>
```

### `returnAllWithLabelsAsync`

Like `returnAllWithLabels` but supports async functions. All functions are invoked concurrently via `Promise.all`.

```ts
import { returnAllWithLabelsAsync } from "return-all";

const { user, settings } = await returnAllWithLabelsAsync({
	user: async () => fetchUser(),
	settings: async () => fetchSettings()
});

// user: Awaited<ReturnType<typeof fetchUser>>
// settings: Awaited<ReturnType<typeof fetchSettings>>
```

## Result rules

- For flat merges, return plain objects from the current realm or objects with a null prototype. Arrays, class instances and other non-plain results throw a TypeError. TypeScript catches common cases, but cannot distinguish every class from a plain object.
- A later `{ user: { age: 30 } }` replaces an earlier `{ user: { name: "Ana" } }`. Nested objects are shared by reference.
- For a variable-length array of callbacks, inferred keys are optional because the array can be empty. Use a tuple (`as const`) to retain exact order.
- Labeled calls use own enumerable string and symbol keys and preserve each returned object, including arrays and class instances. All callbacks must return objects, directly or via promises for the async variants.
- Use the async variants for promise-returning callbacks. Synchronous calls stop at the first thrown callback error.

## Development

Use Bun 1.3.13 and Node.js 24. Run `bun install --frozen-lockfile`, `bun run check` and `bun run build`.

## API

### `returnAll(...fns)`

| Parameter | Type               | Description                                  |
| --------- | ------------------ | -------------------------------------------- |
| `...fns`  | `(() => object)[]` | Functions whose return values will be merged |

Returns the merged object with later keys taking precedence.

### `returnAllAsync(...fns)`

| Parameter | Type                                  | Description                                                |
| --------- | ------------------------------------- | ---------------------------------------------------------- |
| `...fns`  | `(() => object \| Promise<object>)[]` | Sync or async functions whose return values will be merged |

Returns a `Promise` that resolves to the merged object with later keys taking precedence.

### `returnAllWithLabels(fns)`

| Parameter | Type                                | Description                        |
| --------- | ----------------------------------- | ---------------------------------- |
| `fns`     | `Record<PropertyKey, () => object>` | Object mapping labels to functions |

Returns an object where each key holds the return value of its corresponding function, typed independently per label.

### `returnAllWithLabelsAsync(fns)`

| Parameter | Type                                                   | Description                                      |
| --------- | ------------------------------------------------------ | ------------------------------------------------ |
| `fns`     | `Record<PropertyKey, () => object \| Promise<object>>` | Object mapping labels to sync or async functions |

Returns a `Promise` that resolves to an object where each key holds the awaited return value of its corresponding function, typed independently per label.

## License

MIT
