/** Đệ quy đổi chuỗi số trong response API sang number (giữ hành vi bản cũ). */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export default function convertStringToNumber(data: any): any {
  if (typeof data === "object" && data !== null) {
    Object.keys(data).forEach((key) => {
      const value = data[key];
      if (typeof value === "string" && !isNaN(Number(value))) {
        data[key] = Number(value);
      } else if (typeof value === "object" && value !== null) {
        data[key] = convertStringToNumber(value);
      }
    });
  }
  return data;
}
