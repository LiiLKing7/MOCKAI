import type { QuestionAiExplanation } from "@/data/reading-ai-explanations";
import { BilimIcon } from "@/components/ui/bilim-icon";
import { cn } from "@/lib/utils";

interface AiReviewCardProps {
  explanation: QuestionAiExplanation;
  userAnswer?: string;
  isActive?: boolean;
  onClick?: () => void;
  id?: string;
}

export function AiQuestionReviewCard({
  explanation: aiExpl,
  userAnswer = "",
  isActive = false,
  onClick,
  id,
}: AiReviewCardProps) {
  if (!aiExpl) {
    return null;
  }

  const questionId = aiExpl.questionId;

  const cleanUser = userAnswer.trim();
  const cleanCorrect = aiExpl.correctAnswer.trim();
  const isCorrect = cleanUser.toLowerCase() === cleanCorrect.toLowerCase();
  const isEmpty = cleanUser === "";

  return (
    <div
      id={id || `ai-card-${questionId}`}
      onClick={onClick}
      className={cn(
        "ai-review-card paper-box p-4 sm:p-5 rounded-[22px] transition-all cursor-pointer relative",
        isActive
          ? "border-[3.5px] border-[#1a1a1a] shadow-[6px_6px_0_#1a1a1a] ring-4 ring-[#ffd84d]/70 bg-[#ffffff]"
          : "border-[3px] border-[#1a1a1a] shadow-[4px_4px_0_#1a1a1a] hover:shadow-[5px_5px_0_#1a1a1a] hover:-translate-y-0.5 bg-[#fdfcf7]"
      )}
    >
      {/* Header: Badge + Uzbek Title + Status */}
      <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b-2 border-dashed border-[var(--paper-line)]">
        <div className="flex items-center gap-2.5 flex-wrap">
          <span
            className={cn(
              "badge font-black text-xs px-2.5 py-1 flex items-center gap-1 shadow-[2px_2px_0_#1a1a1a]",
              isCorrect ? "bg" : isEmpty ? "by" : "br"
            )}
          >
            <span>#{aiExpl.gapOrNum}</span>
          </span>
          <h3 className="text-sm sm:text-base font-black text-[#1a1a1a]">
            {aiExpl.uzbekTitle}
          </h3>
        </div>

        <div>
          {isCorrect ? (
            <span className="badge bg font-black text-xs px-2.5 py-1 flex items-center gap-1 shadow-[2px_2px_0_#1a1a1a]">
              <BilimIcon name="check" size={14} />
              <span>To'g'ri</span>
            </span>
          ) : isEmpty ? (
            <span className="badge by font-black text-xs px-2.5 py-1 flex items-center gap-1 shadow-[2px_2px_0_#1a1a1a]">
              <span>Javob yo'q</span>
            </span>
          ) : (
            <span className="badge br font-black text-xs px-2.5 py-1 flex items-center gap-1 shadow-[2px_2px_0_#1a1a1a]">
              <span>Xato</span>
            </span>
          )}
        </div>
      </div>

      {/* Comparison row: Sizning javobingiz vs To'g'ri javob */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-3 bg-[#f5f1e8] p-2.5 rounded-xl border-2 border-[#1a1a1a]">
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-black uppercase text-[#706f64] shrink-0">
            Sizning javobingiz:
          </span>
          <span
            className={cn(
              "font-black text-xs sm:text-sm px-2 py-0.5 rounded-md border",
              isCorrect
                ? "bg-[#dcfce7] text-[#155724] border-[#155724]"
                : isEmpty
                ? "bg-[#fef3c7] text-[#92400e] border-[#92400e] italic"
                : "bg-[#fee2e2] text-[#721c24] border-[#721c24] line-through"
            )}
          >
            {cleanUser || "Bo'sh qoldirilgan"}
          </span>
        </div>

        <div className="flex items-center gap-2 sm:justify-end">
          <span className="text-[11px] font-black uppercase text-[#1b5e20] shrink-0">
            To'g'ri javob:
          </span>
          <span className="font-black text-xs sm:text-sm px-2.5 py-0.5 rounded-md bg-[#b6ef88] text-[#1a1a1a] border-2 border-[#1a1a1a] shadow-[1.5px_1.5px_0_#1a1a1a]">
            {aiExpl.correctAnswer}
          </span>
        </div>
      </div>

      {/* Nega to'g'ri? (Deep Uzbek explanation) */}
      <div className="mb-2.5">
        <div className="flex items-center gap-1.5 text-xs font-black text-[#1a1a1a] mb-1">
          <span className="text-base">🎯</span>
          <span>Nega aynan shu to'g'ri?</span>
        </div>
        <p className="text-xs sm:text-[13px] font-bold text-[#2d2d2d] leading-snug pl-3.5 border-l-3 border-[#ffd84d]">
          {aiExpl.uzbekExplanation}
        </p>
      </div>

      {/* Matndagi dalil */}
      {aiExpl.evidenceText && (
        <div className="mb-2.5 bg-[#fffdf5] p-2.5 rounded-xl border border-dashed border-[#1a1a1a] text-xs">
          <span className="font-black text-[11px] text-[#706f64] uppercase block mb-0.5">
            📄 Matndagi dalil:
          </span>
          <p className="italic font-bold text-[#1a1a1a] text-xs sm:text-[12.5px] leading-relaxed">
            "{aiExpl.evidenceText}"
          </p>
        </div>
      )}

      {/* Rule / Collocation tip */}
      {aiExpl.ruleTip && (
        <div className="text-[11.5px] font-extrabold text-[#1a1a1a] bg-[#eef7ff] px-2.5 py-1.5 rounded-xl border-2 border-[#1a1a1a] shadow-[1.5px_1.5px_0_#1a1a1a]">
          {aiExpl.ruleTip}
        </div>
      )}
    </div>
  );
}
