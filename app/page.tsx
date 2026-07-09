"use client";

import { useEffect, useMemo, useState } from "react";

type StepStatus = "pending" | "doing" | "done" | "later";

type Step = {
  id: string;
  title: string;
  minutes: number;
  status: StepStatus;
};

type CheckIn = {
  condition: "tired" | "normal" | "good" | null;
  mood: "low" | "normal" | "high" | null;
  busyness: "light" | "normal" | "heavy" | null;
};

type Streak = {
  count: number;
  lastOpenDate: string | null;
  returnedToday: boolean;
};

const STEPS_STORAGE_KEY = "next-one-steps";
const CHECKIN_STORAGE_KEY = "next-one-checkin";
const STREAK_STORAGE_KEY = "next-one-streak";

const initialSteps: Step[] = [
  {
    id: "first-1",
    title: "水を飲む",
    minutes: 1,
    status: "pending",
  },
  {
    id: "first-2",
    title: "今日やることを1つだけ書く",
    minutes: 2,
    status: "pending",
  },
];

const initialCheckIn: CheckIn = {
  condition: null,
  mood: null,
  busyness: null,
};

const initialStreak: Streak = {
  count: 0,
  lastOpenDate: null,
  returnedToday: false,
};

function getTodayKey() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getYesterdayKey() {
  const date = new Date();
  date.setDate(date.getDate() - 1);

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

export default function Home() {
  const [steps, setSteps] = useState<Step[]>(initialSteps);
  const [checkIn, setCheckIn] = useState<CheckIn>(initialCheckIn);
  const [streak, setStreak] = useState<Streak>(initialStreak);
  const [input, setInput] = useState("");
  const [isReviewOpen, setIsReviewOpen] = useState(false);
  const [isListOpen, setIsListOpen] = useState(false);

  useEffect(() => {
    const savedSteps = localStorage.getItem(STEPS_STORAGE_KEY);
    const savedCheckIn = localStorage.getItem(CHECKIN_STORAGE_KEY);
    const savedStreak = localStorage.getItem(STREAK_STORAGE_KEY);

    if (savedSteps) {
      setSteps(JSON.parse(savedSteps));
    }

    if (savedCheckIn) {
      setCheckIn(JSON.parse(savedCheckIn));
    }

    const today = getTodayKey();
    const yesterday = getYesterdayKey();

    if (savedStreak) {
      const parsedStreak: Streak = JSON.parse(savedStreak);

      if (parsedStreak.lastOpenDate === today) {
        setStreak(parsedStreak);
      } else if (parsedStreak.lastOpenDate === yesterday) {
        setStreak({
          count: parsedStreak.count + 1,
          lastOpenDate: today,
          returnedToday: false,
        });
      } else {
        setStreak({
          count: 1,
          lastOpenDate: today,
          returnedToday: parsedStreak.lastOpenDate !== null,
        });
      }
    } else {
      setStreak({
        count: 1,
        lastOpenDate: today,
        returnedToday: false,
      });
    }
  }, []);

  useEffect(() => {
    localStorage.setItem(STEPS_STORAGE_KEY, JSON.stringify(steps));
  }, [steps]);

  useEffect(() => {
    localStorage.setItem(CHECKIN_STORAGE_KEY, JSON.stringify(checkIn));
  }, [checkIn]);

  useEffect(() => {
    localStorage.setItem(STREAK_STORAGE_KEY, JSON.stringify(streak));
  }, [streak]);

  const currentStep = useMemo(() => {
    return (
      steps.find((step) => step.status === "doing") ??
      steps.find((step) => step.status === "pending")
    );
  }, [steps]);

  const doneSteps = steps.filter((step) => step.status === "done");
  const remainingSteps = steps.filter((step) => step.status !== "done");

  const doneCount = doneSteps.length;
  const progress =
    steps.length === 0 ? 0 : Math.round((doneCount / steps.length) * 100);

  const coachMessage = useMemo(() => {
    if (!checkIn.condition || !checkIn.mood || !checkIn.busyness) {
      return "まず今日の状態を3つだけ選んでください。";
    }

    if (checkIn.condition === "tired" || checkIn.mood === "low") {
      return "今日は軽めに組みます。まずは小さい行動だけで十分です。";
    }

    if (checkIn.busyness === "heavy") {
      return "今日は忙しい日です。重要なものだけ残して、余計なタスクは後回しにします。";
    }

    if (checkIn.condition === "good" && checkIn.mood === "high") {
      return "今日は動きやすい日です。重めのタスクを先に進めましょう。";
    }

    return "今日は通常運転です。次の1個だけ進めます。";
  }, [checkIn]);

  function addSteps() {
    const titles = input
      .split("\n")
      .map((text) => text.trim())
      .filter(Boolean);

    if (titles.length === 0) return;

    const newSteps: Step[] = titles.flatMap((title) => {
      let smallActions: string[] = [];

      if (title.includes("研究") || title.includes("解析")) {
        smallActions = [
          "研究用のファイルを開く",
          "対象データを1つだけ選ぶ",
          "結果を確認する",
          "気づいたことを1行メモする",
        ];
      } else if (title.includes("レポート")) {
        smallActions = [
          "提出条件を確認する",
          "見出しを1つ作る",
          "本文を5分だけ書く",
          "保存する",
        ];
      } else if (title.includes("洗濯")) {
        smallActions = [
          "洗濯物を洗濯機に入れる",
          "洗剤を入れる",
          "洗濯機を回す",
        ];
      } else if (title.includes("ジム") || title.includes("筋トレ")) {
        smallActions = [
          "ジムに行く準備をする",
          "家を出る",
          "最初の1種目だけ始める",
        ];
      } else if (title.includes("メール") || title.includes("返信")) {
        smallActions = [
          "返信するメールを開く",
          "1文だけ下書きする",
          "送信前に確認する",
          "送信する",
        ];
      } else {
        smallActions = [
          `${title}を始める準備をする`,
          `${title}を5分だけ進める`,
        ];
      }

      return smallActions.map((action, index) => ({
        id: crypto.randomUUID(),
        title: action,
        minutes: index === 0 ? 1 : 5,
        status: "pending" as StepStatus,
      }));
    });

    setSteps((prev) => [...prev, ...newSteps]);
    setInput("");
  }

  function updateStep(id: string, status: StepStatus) {
    setSteps((prev) =>
      prev.map((step) =>
        step.id === id
          ? {
              ...step,
              status,
            }
          : step
      )
    );
  }

  function makeSmaller(id: string) {
    const target = steps.find((step) => step.id === id);
    if (!target) return;

    const smallerStep: Step = {
      id: crypto.randomUUID(),
      title: `${target.title}の最初の1分だけやる`,
      minutes: 1,
      status: "pending",
    };

    setSteps((prev) => {
      const index = prev.findIndex((step) => step.id === id);
      const copied = [...prev];
      copied.splice(index, 0, smallerStep);
      return copied;
    });
  }

  function moveLater(id: string) {
    setSteps((prev) => {
      const target = prev.find((step) => step.id === id);
      if (!target) return prev;

      const others = prev.filter((step) => step.id !== id);
      return [...others, { ...target, status: "pending" }];
    });
  }

  function deleteStep(id: string) {
    setSteps((prev) => prev.filter((step) => step.id !== id));
  }

  function sendRemainingToTomorrow() {
    const tomorrowSteps = remainingSteps.map((step) => ({
      ...step,
      status: "pending" as StepStatus,
    }));

    setSteps([
      {
        id: crypto.randomUUID(),
        title: "水を飲む",
        minutes: 1,
        status: "pending",
      },
      ...tomorrowSteps,
    ]);

    setCheckIn(initialCheckIn);
    setInput("");
    setIsReviewOpen(false);
    setIsListOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function resetToday() {
    setSteps(initialSteps);
    setCheckIn(initialCheckIn);
    setInput("");
    setIsReviewOpen(false);
    setIsListOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <main className="min-h-screen bg-[#f4f1ea] px-5 py-6 text-[#1f1f1f]">
      <div className="mx-auto flex min-h-[calc(100vh-48px)] max-w-md flex-col">
        <header className="mb-6">
          <p className="text-sm font-medium text-[#777]">Next One</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight">
            次の1個だけやる
          </h1>
        </header>

        <section className="mb-5 rounded-3xl bg-white p-5 shadow-sm">
          <h2 className="text-lg font-bold">使い方</h2>

          <div className="mt-4 space-y-3 text-sm font-bold text-[#333]">
            <p>1. 朝チェックインで今日の状態を選ぶ</p>
            <p>2. やることを雑に追加する</p>
            <p>3. 表示された「次の1個」だけ進める</p>
          </div>

          <p className="mt-4 text-sm text-[#777]">
            タスクはこの端末のブラウザ内に保存されます。別のスマホやPCにはまだ同期されません。
          </p>
        </section>

        <section className="mb-5 rounded-3xl bg-[#1f1f1f] p-5 text-white shadow-sm">
          <p className="text-sm font-medium text-white/60">
            朝アプリを開いた
          </p>
          <div className="mt-3 flex items-end justify-between">
            <div>
              <p className="text-4xl font-bold">{streak.count}日</p>
              <p className="mt-1 text-sm text-white/60">連続ストリーク</p>
            </div>

            <div className="rounded-2xl bg-white/10 px-4 py-3 text-sm font-bold">
              {streak.returnedToday ? "復帰成功" : "継続中"}
            </div>
          </div>

          <p className="mt-4 text-sm text-white/70">
            完璧に動く必要はありません。今日アプリを開けた時点で戻れています。
          </p>
        </section>

        <section className="mb-5 rounded-3xl bg-white p-5 shadow-sm">
          <h2 className="text-lg font-bold">朝チェックイン</h2>
          <p className="mt-1 text-sm text-[#777]">
            今日の状態を3つだけ選んでください。
          </p>

          <div className="mt-5">
            <p className="mb-2 text-sm font-bold text-[#555]">体調</p>
            <div className="grid grid-cols-3 gap-2">
              <button
                onClick={() =>
                  setCheckIn((prev) => ({ ...prev, condition: "tired" }))
                }
                className={`rounded-2xl px-3 py-3 text-sm font-bold ${
                  checkIn.condition === "tired"
                    ? "bg-[#1f1f1f] text-white"
                    : "bg-[#eee] text-[#333]"
                }`}
              >
                眠い
              </button>
              <button
                onClick={() =>
                  setCheckIn((prev) => ({ ...prev, condition: "normal" }))
                }
                className={`rounded-2xl px-3 py-3 text-sm font-bold ${
                  checkIn.condition === "normal"
                    ? "bg-[#1f1f1f] text-white"
                    : "bg-[#eee] text-[#333]"
                }`}
              >
                普通
              </button>
              <button
                onClick={() =>
                  setCheckIn((prev) => ({ ...prev, condition: "good" }))
                }
                className={`rounded-2xl px-3 py-3 text-sm font-bold ${
                  checkIn.condition === "good"
                    ? "bg-[#1f1f1f] text-white"
                    : "bg-[#eee] text-[#333]"
                }`}
              >
                元気
              </button>
            </div>
          </div>

          <div className="mt-5">
            <p className="mb-2 text-sm font-bold text-[#555]">気分</p>
            <div className="grid grid-cols-3 gap-2">
              <button
                onClick={() =>
                  setCheckIn((prev) => ({ ...prev, mood: "low" }))
                }
                className={`rounded-2xl px-3 py-3 text-sm font-bold ${
                  checkIn.mood === "low"
                    ? "bg-[#1f1f1f] text-white"
                    : "bg-[#eee] text-[#333]"
                }`}
              >
                低い
              </button>
              <button
                onClick={() =>
                  setCheckIn((prev) => ({ ...prev, mood: "normal" }))
                }
                className={`rounded-2xl px-3 py-3 text-sm font-bold ${
                  checkIn.mood === "normal"
                    ? "bg-[#1f1f1f] text-white"
                    : "bg-[#eee] text-[#333]"
                }`}
              >
                普通
              </button>
              <button
                onClick={() =>
                  setCheckIn((prev) => ({ ...prev, mood: "high" }))
                }
                className={`rounded-2xl px-3 py-3 text-sm font-bold ${
                  checkIn.mood === "high"
                    ? "bg-[#1f1f1f] text-white"
                    : "bg-[#eee] text-[#333]"
                }`}
              >
                高い
              </button>
            </div>
          </div>

          <div className="mt-5">
            <p className="mb-2 text-sm font-bold text-[#555]">忙しさ</p>
            <div className="grid grid-cols-3 gap-2">
              <button
                onClick={() =>
                  setCheckIn((prev) => ({ ...prev, busyness: "light" }))
                }
                className={`rounded-2xl px-3 py-3 text-sm font-bold ${
                  checkIn.busyness === "light"
                    ? "bg-[#1f1f1f] text-white"
                    : "bg-[#eee] text-[#333]"
                }`}
              >
                軽い
              </button>
              <button
                onClick={() =>
                  setCheckIn((prev) => ({ ...prev, busyness: "normal" }))
                }
                className={`rounded-2xl px-3 py-3 text-sm font-bold ${
                  checkIn.busyness === "normal"
                    ? "bg-[#1f1f1f] text-white"
                    : "bg-[#eee] text-[#333]"
                }`}
              >
                普通
              </button>
              <button
                onClick={() =>
                  setCheckIn((prev) => ({ ...prev, busyness: "heavy" }))
                }
                className={`rounded-2xl px-3 py-3 text-sm font-bold ${
                  checkIn.busyness === "heavy"
                    ? "bg-[#1f1f1f] text-white"
                    : "bg-[#eee] text-[#333]"
                }`}
              >
                重い
              </button>
            </div>
          </div>

          <div className="mt-5 rounded-2xl bg-[#f4f1ea] p-4">
            <p className="text-sm font-bold text-[#555]">今日の方針</p>
            <p className="mt-2 text-base font-bold">{coachMessage}</p>
          </div>
        </section>

        <section className="mb-5 rounded-3xl bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between">
            <p className="text-sm font-semibold text-[#777]">今日の進捗</p>
            <p className="text-sm font-bold">{progress}%</p>
          </div>

          <div className="h-3 overflow-hidden rounded-full bg-[#eee]">
            <div
              className="h-full rounded-full bg-[#222]"
              style={{ width: `${progress}%` }}
            />
          </div>
        </section>

        <section className="mb-5 flex-1 rounded-3xl bg-[#1f1f1f] p-6 text-white shadow-sm">
          <p className="text-sm font-medium text-white/60">今やること</p>

          {currentStep ? (
            <>
              <h2 className="mt-5 text-4xl font-bold leading-tight">
                {currentStep.title}
              </h2>

              <p className="mt-4 text-sm text-white/60">
                目安：{currentStep.minutes}分
              </p>

              <div className="mt-8 grid gap-3">
                {currentStep.status !== "doing" && (
                  <button
                    onClick={() => updateStep(currentStep.id, "doing")}
                    className="rounded-2xl bg-white px-4 py-4 text-base font-bold text-[#1f1f1f]"
                  >
                    開始する
                  </button>
                )}

                <button
                  onClick={() => updateStep(currentStep.id, "done")}
                  className="rounded-2xl bg-[#a7f3d0] px-4 py-4 text-base font-bold text-[#064e3b]"
                >
                  できた
                </button>

                <button
                  onClick={() => makeSmaller(currentStep.id)}
                  className="rounded-2xl bg-white/10 px-4 py-4 text-base font-bold text-white"
                >
                  小さくする
                </button>

                <button
                  onClick={() => moveLater(currentStep.id)}
                  className="rounded-2xl bg-white/10 px-4 py-4 text-base font-bold text-white"
                >
                  あとで
                </button>
              </div>
            </>
          ) : (
            <div className="mt-10">
              <h2 className="text-3xl font-bold">今日はここまで</h2>
              <p className="mt-4 text-white/60">
                残りのタスクはありません。
              </p>
            </div>
          )}
        </section>

        <section className="mb-5 rounded-3xl bg-white p-5 shadow-sm">
          <h3 className="text-lg font-bold">やることを雑に追加</h3>
          <p className="mt-1 text-sm text-[#777]">
            1行に1つずつ書いてください。
          </p>

          <textarea
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder={"研究の解析\n洗濯\nジム\nメール返信"}
            className="mt-4 h-28 w-full resize-none rounded-2xl border border-[#ddd] bg-[#fafafa] p-4 text-base outline-none focus:border-[#222]"
          />

          <div className="mt-3 grid grid-cols-2 gap-3">
            <button
              onClick={addSteps}
              className="rounded-2xl bg-[#1f1f1f] px-4 py-3 font-bold text-white"
            >
              追加
            </button>

            <button
              onClick={resetToday}
              className="rounded-2xl bg-[#eee] px-4 py-3 font-bold text-[#333]"
            >
              今日をリセット
            </button>
          </div>
        </section>

        <section className="mb-5 rounded-3xl bg-white p-5 shadow-sm">
          <button
            onClick={() => setIsListOpen((prev) => !prev)}
            className="w-full rounded-2xl bg-[#eee] px-4 py-4 text-base font-bold text-[#333]"
          >
            今日のタスク一覧を開く
          </button>

          {isListOpen && (
            <div className="mt-5">
              <h3 className="text-xl font-bold">今日のタスク一覧</h3>

              {steps.length > 0 ? (
                <ul className="mt-4 space-y-3">
                  {steps.map((step) => (
                    <li key={step.id} className="rounded-2xl bg-[#f4f1ea] p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-bold">{step.title}</p>
                          <p className="mt-1 text-sm text-[#777]">
                            状態：
                            {step.status === "pending" && "未着手"}
                            {step.status === "doing" && "進行中"}
                            {step.status === "done" && "完了"}
                            {step.status === "later" && "あとで"} / 目安：
                            {step.minutes}分
                          </p>
                        </div>

                        <button
                          onClick={() => deleteStep(step.id)}
                          className="shrink-0 rounded-xl bg-white px-3 py-2 text-sm font-bold text-[#b91c1c]"
                        >
                          削除
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-4 text-sm text-[#777]">
                  タスクはありません。
                </p>
              )}
            </div>
          )}
        </section>

        <section className="mb-8 rounded-3xl bg-white p-5 shadow-sm">
          <button
            onClick={() => setIsReviewOpen((prev) => !prev)}
            className="w-full rounded-2xl bg-[#1f1f1f] px-4 py-4 text-base font-bold text-white"
          >
            夜の回収を開く
          </button>

          {isReviewOpen && (
            <div className="mt-5">
              <h3 className="text-xl font-bold">今日の回収</h3>

              <div className="mt-5 rounded-2xl bg-[#f4f1ea] p-4">
                <p className="text-sm font-bold text-[#555]">できたこと</p>

                {doneSteps.length > 0 ? (
                  <ul className="mt-3 space-y-2">
                    {doneSteps.map((step) => (
                      <li key={step.id} className="text-sm font-bold">
                        ・{step.title}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-3 text-sm text-[#777]">
                    まだ完了したものはありません。
                  </p>
                )}
              </div>

              <div className="mt-4 rounded-2xl bg-[#f4f1ea] p-4">
                <p className="text-sm font-bold text-[#555]">
                  残っていること
                </p>

                {remainingSteps.length > 0 ? (
                  <ul className="mt-3 space-y-2">
                    {remainingSteps.map((step) => (
                      <li key={step.id} className="text-sm font-bold">
                        ・{step.title}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-3 text-sm text-[#777]">
                    残っているタスクはありません。
                  </p>
                )}
              </div>

              <div className="mt-5 grid gap-3">
                <button
                  onClick={sendRemainingToTomorrow}
                  className="rounded-2xl bg-[#a7f3d0] px-4 py-4 text-base font-bold text-[#064e3b]"
                >
                  残りを明日に回す
                </button>

                <button
                  onClick={resetToday}
                  className="rounded-2xl bg-[#eee] px-4 py-4 text-base font-bold text-[#333]"
                >
                  完全にリセット
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}