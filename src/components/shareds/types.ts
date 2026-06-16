// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type RecordLike = Record<string, any>;

export type Merge<TFirst extends RecordLike, TTwo extends RecordLike> = Prettify<
  Omit<TFirst, keyof TTwo> & TTwo
>;
export type Prettify<T> = {
  [K in keyof T]: T[K];
} & {};

export type Exclusive<
  TItem extends RecordLike,
  TUnion extends RecordLike = TItem,
> = TItem extends TUnion ? GetDiffRecord<TUnion, TItem> : never;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type AllKeys<T> = T extends any ? keyof T : never;

export type GetDiffRecord<TUnion extends RecordLike, TItem extends RecordLike> = TItem & {
  [K in Exclude<AllKeys<TUnion>, AllKeys<TItem>>]?: never;
};
