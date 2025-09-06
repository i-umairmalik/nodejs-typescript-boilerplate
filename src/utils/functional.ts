import * as R from "ramda";

// Functional utilities
export const pipe = R.pipe;
export const compose = R.compose;
export const curry = R.curry;
export const map = R.map;
export const filter = R.filter;
export const reduce = R.reduce;

// Maybe monad for handling null/undefined
export type Maybe<T> = T | null | undefined;

export const maybe =
  <T, U>(fn: (value: T) => U) =>
  (value: Maybe<T>): Maybe<U> => {
    return value != null ? fn(value) : null;
  };

// Either monad for error handling
export type Either<L, R> =
  | { type: "left"; value: L }
  | { type: "right"; value: R };

export const left = <L>(value: L): Either<L, never> => ({
  type: "left",
  value,
});
export const right = <R>(value: R): Either<never, R> => ({
  type: "right",
  value,
});

export const mapEither =
  <L, R, R2>(fn: (value: R) => R2) =>
  (either: Either<L, R>): Either<L, R2> => {
    return either.type === "right" ? right(fn(either.value)) : either;
  };

export const chainEither =
  <L, R, R2>(fn: (value: R) => Either<L, R2>) =>
  (either: Either<L, R>): Either<L, R2> => {
    return either.type === "right" ? fn(either.value) : either;
  };
  export const chainEitherAsync = <L, R, R2>(fn: (value: R) => Promise<Either<L, R2>>) => 
  async (either: Either<L, R>): Promise<Either<L, R2>> => {
    return either.type === 'right' ? await fn(either.value) : either;
  };

// Async utilities
export const tryCatch =
  <T>(fn: () => Promise<T>) =>
  async (): Promise<Either<Error, T>> => {
    try {
      const result = await fn();
      return right(result);
    } catch (error) {
      return left(error as Error);
    }
  };

export const asyncPipe =
  (...fns: Array<(arg: any) => Promise<any>>) =>
  (initialValue: any) =>
    fns.reduce(async (acc, fn) => fn(await acc), Promise.resolve(initialValue));
