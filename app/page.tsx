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
const FEEDBACK_URL = "https://forms.gle/N3YUnxK4UjPy7q1G6";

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

function getDateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getTodayKey() {
  return getDateKey(new Date());
}

function getYesterdayKey() {
  const date = new Date();
  date.setDate(date.getDate() - 1);
  return getDateKey(date);
}

function getStatusLabel(status: StepStatus) {
  if (status === "pending") return "未着手";
  if (status === "doing") return "進行中";
  if (status === "done") return "完了";
  return "あとで";
}

export default function Home() {
  const [steps, setSteps] = useState<Step[]>(initialSteps);
  const [checkIn, setCheckIn] = useState<CheckIn>(initialCheckIn);
  const [streak, setStreak] = useState<Streak>(initialStreak);
  const [input, setInput] = useState("");
  const [isReviewOpen, setIsReviewOpen] = useState(false);
  const [isListOpen, setIsListOpen] = useState(false);
  const [isGuideOpen, setIsGuideOpen] = useState(false);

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

  const progress =
    steps.length === 0
      ? 0
      : Math.round((doneSteps.length / steps.length) * 100);

  const isCheckInComplete =
    checkIn.condition !== null &&
    checkIn.mood !== null &&
    checkIn.busyness !== null;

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
      prev.map((step) => (step.id === id ? { ...step, status } : step))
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

      copied[index] = {
        ...copied[index],
        status: "pending",
      };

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
        <header className="mb-5 flex items-start justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-[#777]">Next One</p>
            <h1 className="mt-1 text-3xl font-bold tracking-tight">
              次の1個だけやる
            </h1>
          </div>

          <div className="shrink-0 rounded-2xl bg-white px-3 py-2 text-right shadow-sm">
            <p className="text-lg font-bold">{streak.count}日</p>
            <p className="text-xs font-bold text-[#777]">
              {streak.returnedToday ? "復帰" : "継続"}
            </p>
          </div>
        </header>

        <section className="mb-5 rounded-3xl bg-[#1f1f1f] p-6 text-white shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm font-medium text-white/60">今やること</p>
            <p className="rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-white/70">
              {isCheckInComplete ? "今日の方針設定済み" : "朝チェックイン未完了"}
            </p>
          </div>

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

        <section className="mb-5 rounded-3xl bg-white p-5 shadow-sm">
          <h2 className="text-lg font-bold">朝チェックイン</h2>
          <p className="mt-1 text-sm text-[#777]">
            今日の状態を3つだけ選んでください。
          </p>

          <div className="mt-5">
            <p className="mb-2 text-sm font-bold text-[#555]">体調</p>
            <div className="grid grid-cols-3 gap-2">
              {[
                ["tired", "眠い"],
                ["normal", "普通"],
                ["good", "元気"],
              ].map(([value, label]) => (
                <button
                  key={value}
                  onClick={() =>
                    setCheckIn((prev) => ({
                      ...prev,
                      condition: value as CheckIn["condition"],
                    }))
                  }
                  className={`rounded-2xl px-3 py-3 text-sm font-bold ${
                    checkIn.condition === value
                      ? "bg-[#1f1f1f] text-white"
                      : "bg-[#eee] text-[#333]"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-5">
            <p className="mb-2 text-sm font-bold text-[#555]">気分</p>
            <div className="grid grid-cols-3 gap-2">
              {[
                ["low", "低い"],
                ["normal", "普通"],
                ["high", "高い"],
              ].map(([value, label]) => (
                <button
                  key={value}
                  onClick={() =>
                    setCheckIn((prev) => ({
                      ...prev,
                      mood: value as CheckIn["mood"],
                    }))
                  }
                  className={`rounded-2xl px-3 py-3 text-sm font-bold ${
                    checkIn.mood === value
                      ? "bg-[#1f1f1f] text-white"
                      : "bg-[#eee] text-[#333]"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-5">
            <p className="mb-2 text-sm font-bold text-[#555]">忙しさ</p>
            <div className="grid grid-cols-3 gap-2">
              {[
                ["light", "軽い"],
                ["normal", "普通"],
                ["heavy", "重い"],
              ].map(([value, label]) => (
                <button
                  key={value}
                  onClick={() =>
                    setCheckIn((prev) => ({
                      ...prev,
                      busyness: value as CheckIn["busyness"],
                    }))
                  }
                  className={`rounded-2xl px-3 py-3 text-sm font-bold ${
                    checkIn.busyness === value
                      ? "bg-[#1f1f1f] text-white"
                      : "bg-[#eee] text-[#333]"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-5 rounded-2xl bg-[#f4f1ea] p-4">
            <p className="text-sm font-bold text-[#555]">今日の方針</p>
            <p className="mt-2 text-base font-bold">{coachMessage}</p>
          </div>
        </section>

        <section className="mb-5 rounded-3xl bg-white p-5 shadow-sm">
          <h3 className="text-lg font-bold">やることを雑に追加</h3>
          <p className="mt-1 text-sm text-[#777]">
            1行に1つずつ書いてください。入力後、自動で小さい行動に分解します。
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
                            状態：{getStatusLabel(step.status)} / 目安：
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

        <section className="mb-5 rounded-3xl bg-white p-5 shadow-sm">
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

        <section className="mb-5 rounded-3xl bg-white p-5 shadow-sm">
          <button
            onClick={() => setIsGuideOpen((prev) => !prev)}
            className="w-full rounded-2xl bg-[#eee] px-4 py-4 text-base font-bold text-[#333]"
          >
            使い方を開く
          </button>

          {isGuideOpen && (
            <div className="mt-5">
              <h2 className="text-lg font-bold">使い方</h2>

              <div className="mt-4 space-y-3 text-sm font-bold text-[#333]">
                <p>1. 朝チェックインで今日の状態を選ぶ</p>
                <p>2. やることを雑に追加する</p>
                <p>3. 表示された「次の1個」だけ進める</p>
              </div>

              <p className="mt-4 text-sm text-[#777]">
                タスクはこの端末のブラウザ内に保存されます。別のスマホやPCにはまだ同期されません。
              </p>
            </div>
          )}
        </section>

        <section className="mb-8 rounded-3xl bg-white p-5 shadow-sm">
          <h2 className="text-lg font-bold">フィードバック</h2>

          <p className="mt-2 text-sm text-[#777]">
            使ってみて分かりにくい点や、追加してほしい機能があれば送ってください。
          </p>

          <a
            href={FEEDBACK_URL}
            target="_blank"
            rel="noreferrer"
            className="mt-4 block rounded-2xl bg-[#1f1f1f] px-4 py-4 text-center text-base font-bold text-white"
          >
            感想を送る
          </a>
        </section>
      </div>
    </main>
  );
}