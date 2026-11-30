import { notFound } from "next/navigation";
import { Lesson } from "./lesson";
export default async function Page({
  params,
}: {
  params: Promise<{ number: string }>;
}) {
  const { number } = await params;
  if (!/^([1-9]|1[0-5])$/.test(number)) notFound();
  return <Lesson number={Number(number)} />;
}
