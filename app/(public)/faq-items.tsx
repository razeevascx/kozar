import { Plus } from "lucide-react";

export function FaqItems({
  questions,
}: Readonly<{
  questions: readonly (readonly [string, string])[];
}>) {
  return (
    <>
      {questions.map(([question, answer]) => (
        <details key={question} name="faq">
          <summary>
            {question}
            <Plus size={20} aria-hidden="true" />
          </summary>
          <p>{answer}</p>
        </details>
      ))}
    </>
  );
}
