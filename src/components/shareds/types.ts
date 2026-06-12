// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type RecordLike = Record<string, any>;

export type Merge<TFirst extends RecordLike, TTwo extends RecordLike> = Prettify<
    Omit<TFirst, keyof TTwo> & TTwo
>;
export type Prettify<T> = {
    [K in keyof T]: T[K];
} & {};
