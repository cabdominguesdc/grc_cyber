export interface QuestionOption {
  label: string
  score: number
  order: number
}

export interface ParsedQuestion {
  num: number
  weight: number
  text: string
  options: QuestionOption[]
}

// Format: num;peso;texto_pergunta;(opcao1,opcao2,...);(score1;score2;...)
// Example: 1;10;A entidade tem ISO 27001;(sim,não);(100;0)
export function parseSupplierCSV(content: string): ParsedQuestion[] {
  const lines = content
    .split('\n')
    .map((l) => l.replace(/\r$/, '').trim())
    .filter(Boolean)

  const questions: ParsedQuestion[] = []

  for (const line of lines) {
    if (!/^\d/.test(line)) continue // skip header/non-question lines

    // Greedy (.+) naturally finds the LAST ;\(options\);\(scores\) at end of line
    const match = line.match(/^(\d+);(\d+(?:[.,]\d+)?);(.+);\(([^)]+)\);\(([^)]+)\)$/)
    if (!match) continue

    const [, numStr, weightStr, text, optionStr, scoreStr] = match
    const optionLabels = optionStr.split(',').map((s) => s.trim())
    const scores = scoreStr.split(';').map((s) => parseFloat(s.replace(',', '.')))

    if (optionLabels.length !== scores.length) continue

    questions.push({
      num: parseInt(numStr, 10),
      weight: parseFloat(weightStr.replace(',', '.')),
      text: text.trim(),
      options: optionLabels.map((label, i) => ({
        label,
        score: scores[i],
        order: i,
      })),
    })
  }

  return questions.sort((a, b) => a.num - b.num)
}

// score = Σ(weight_i * selectedScore_i) / totalWeight  → 0..100
export function computeAssessmentScore(
  answers: { weight: number; selectedScore: number }[]
): number {
  const totalWeight = answers.reduce((s, a) => s + a.weight, 0)
  if (totalWeight === 0) return 0
  const raw = answers.reduce((s, a) => s + a.weight * a.selectedScore, 0)
  return Math.round((raw / totalWeight) * 10) / 10
}

export function scoreToRiskLabel(score: number): string {
  if (score >= 85) return 'Baixo'
  if (score >= 65) return 'Médio'
  if (score >= 40) return 'Alto'
  return 'Crítico'
}

export function scoreToRiskColor(score: number): string {
  if (score >= 85) return 'bg-green-100 text-green-800'
  if (score >= 65) return 'bg-yellow-100 text-yellow-800'
  if (score >= 40) return 'bg-orange-100 text-orange-800'
  return 'bg-red-100 text-red-800'
}
