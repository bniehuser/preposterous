type AnyArrayMap = <T>(array: T[], callback: (item:T, i?: number, a?: T[]) => void) => Promise<void>;

export const asyncForEach: AnyArrayMap = async (array, callback) => {
  for (let i = 0; i < array.length; i++) {
    await callback(array[i], i, array);
  }
}
