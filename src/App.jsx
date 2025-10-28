import React, { useEffect, useState } from 'react'
import RecipeCard from './components/RecipeCard'

const API_BASE = 'https://www.themealdb.com/api/json/v1/1'

export default function App() {
  const [ingredient, setIngredient] = useState('')
  const [meals, setMeals] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [selectedMeal, setSelectedMeal] = useState(null)
  const [detailsLoading, setDetailsLoading] = useState(false)
  const [matchMode, setMatchMode] = useState('AND') // AND or OR

  const parseIngredientList = (text) => {
    return [...new Set(text.split(',').map(s => s.trim()).filter(Boolean).map(s => s.toLowerCase()))]
  }

  const fetchMeals = async () => {
    const list = parseIngredientList(ingredient)
    if (list.length === 0) {
      setError('Please enter at least one ingredient.')
      setMeals([])
      return
    }

    setLoading(true)
    setError('')
    try {
      if (list.length === 1) {
        const res = await fetch(`${API_BASE}/filter.php?i=${encodeURIComponent(list[0])}`)
        if (!res.ok) throw new Error('Network response was not ok')
        const data = await res.json()
        if (!data.meals) {
          setMeals([])
          setError('No recipes found.')
        } else {
          setMeals(data.meals)
        }
        return
      }

      // Multi-ingredient
      const responses = await Promise.all(list.map(i => fetch(`${API_BASE}/filter.php?i=${encodeURIComponent(i)}`)))
      if (responses.some(r => !r.ok)) throw new Error('Network response was not ok')
      const payloads = await Promise.all(responses.map(r => r.json()))

      const validLists = payloads.map(p => p.meals || [])

      if (matchMode === 'OR') {
        const map = new Map()
        validLists.forEach(arr => {
          arr.forEach(m => {
            if (!map.has(m.idMeal)) map.set(m.idMeal, m)
          })
        })
        const unionMeals = [...map.values()]
        if (unionMeals.length === 0) {
          setMeals([])
          setError('No recipes found.')
        } else {
          setMeals(unionMeals)
        }
        return
      }

      // AND: intersect by idMeal
      if (validLists.some(arr => arr.length === 0)) {
        setMeals([])
        setError('No recipes found for these ingredients.')
      } else {
        let intersectionIds = null
        validLists.forEach(arr => {
          const ids = new Set(arr.map(m => m.idMeal))
          if (intersectionIds === null) intersectionIds = ids
          else intersectionIds = new Set([...intersectionIds].filter(id => ids.has(id)))
        })

        if (!intersectionIds || intersectionIds.size === 0) {
          setMeals([])
          setError('No recipes found for these ingredients.')
        } else {
          const firstMap = new Map(validLists[0].map(m => [m.idMeal, m]))
          const intersectMeals = [...intersectionIds]
            .map(id => firstMap.get(id) || validLists.find(arr => arr.find(m => m.idMeal === id))?.find(m => m.idMeal === id))
            .filter(Boolean)
          setMeals(intersectMeals)
        }
      }
    } catch (err) {
      setMeals([])
      setError('Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const onKeyDown = (e) => {
    if (e.key === 'Enter') fetchMeals()
  }

  const viewDetails = async (mealId) => {
    setDetailsLoading(true)
    try {
      const res = await fetch(`${API_BASE}/lookup.php?i=${mealId}`)
      if (!res.ok) throw new Error('Network response was not ok')
      const data = await res.json()
      const meal = data?.meals?.[0]
      if (meal) setSelectedMeal(meal)
    } catch (e) {
      // silently ignore for modal
    } finally {
      setDetailsLoading(false)
    }
  }

  const closeModal = () => setSelectedMeal(null)

  useEffect(() => {
    // Prefill an example search for better UX
    setIngredient('chicken')
  }, [])

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-5xl">
        <header className="text-center mb-8">
          <h1 className="text-3xl md:text-4xl font-bold text-brand-700">🍳 Recipe Finder</h1>
          <p className="text-gray-600 mt-2">Search quick recipes by ingredient(s)</p>
        </header>

        <div className="bg-white shadow-sm rounded-xl p-4 md:p-6 mb-8 border border-gray-100">
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              value={ingredient}
              onChange={(e) => setIngredient(e.target.value)}
              onKeyDown={onKeyDown}
              placeholder="e.g. chicken, onion, rice (comma-separated)"
              className="flex-1 rounded-lg border border-gray-300 px-4 py-3 focus:outline-none focus:ring-2 focus:ring-brand-400"
            />
            <select
              value={matchMode}
              onChange={(e) => setMatchMode(e.target.value)}
              className="rounded-lg border border-gray-300 px-3 py-3 bg-white text-gray-700"
              aria-label="Match mode"
            >
              <option value="AND">Match all</option>
              <option value="OR">Match any</option>
            </select>
            <button
              onClick={fetchMeals}
              className="inline-flex items-center justify-center rounded-lg bg-brand-600 hover:bg-brand-700 text-white px-5 py-3 font-medium shadow-sm transition"
            >
              Search
            </button>
          </div>
          <p className="mt-2 text-xs text-gray-500">Tip: separate multiple ingredients with commas. Mode: {matchMode === 'AND' ? 'all ingredients must match' : 'any ingredient can match'}.</p>
          {loading && (
            <div className="mt-4 flex items-center gap-3 text-brand-700">
              <div className="loader" />
              <span>Loading…</span>
            </div>
          )}
          {error && !loading && (
            <p className="mt-4 text-red-600">{error}</p>
          )}
        </div>

        <main>
          {(!loading && !error && meals.length === 0) ? (
            <p className="text-center text-gray-500">Try searching for an ingredient above.</p>
          ) : null}

          <div className="grid gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
            {meals.map((m) => (
              <RecipeCard
                key={m.idMeal}
                title={m.strMeal}
                image={m.strMealThumb}
                onViewDetails={() => viewDetails(m.idMeal)}
              />
            ))}
          </div>
        </main>

        {/* Modal for details */}
        {selectedMeal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onClick={closeModal}>
            <div className="bg-white rounded-xl max-w-2xl w-full shadow-xl overflow-hidden" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-start justify-between p-4 border-b">
                <h2 className="text-xl font-semibold text-gray-800">{selectedMeal.strMeal}</h2>
                <button onClick={closeModal} className="text-gray-500 hover:text-gray-700">✕</button>
              </div>
              {detailsLoading ? (
                <div className="p-6 flex items-center gap-3 text-brand-700">
                  <div className="loader" />
                  <span>Loading details…</span>
                </div>
              ) : (
                <div className="p-6 space-y-4 max-h-[70vh] overflow-auto">
                  <img src={selectedMeal.strMealThumb} alt={selectedMeal.strMeal} className="w-full rounded-lg" />
                  <div>
                    <h3 className="font-semibold text-gray-800 mb-2">Ingredients</h3>
                    <ul className="list-disc list-inside space-y-1 text-sm text-gray-700">
                      {Array.from({ length: 20 }, (_, i) => i + 1)
                        .map((i) => ({
                          ingredient: selectedMeal[`strIngredient${i}`],
                          measure: selectedMeal[`strMeasure${i}`],
                        }))
                        .filter((it) => it.ingredient && it.ingredient.trim())
                        .map((it, idx) => (
                          <li key={idx}>{it.ingredient} — {it.measure}</li>
                        ))}
                    </ul>
                  </div>
                  {selectedMeal.strInstructions && (
                    <div>
                      <h3 className="font-semibold text-gray-800 mb-2">Instructions</h3>
                      <p className="whitespace-pre-line text-sm text-gray-700">{selectedMeal.strInstructions}</p>
                    </div>
                  )}
                  <div className="flex gap-3 pt-2">
                    {selectedMeal.strYoutube && (
                      <a
                        href={selectedMeal.strYoutube}
                        target="_blank"
                        rel="noreferrer"
                        className="text-brand-700 hover:text-brand-800 underline text-sm"
                      >
                        Watch on YouTube
                      </a>
                    )}
                    {selectedMeal.strSource && (
                      <a
                        href={selectedMeal.strSource}
                        target="_blank"
                        rel="noreferrer"
                        className="text-brand-700 hover:text-brand-800 underline text-sm"
                      >
                        Source
                      </a>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        <footer className="text-center text-xs text-gray-500 mt-10 mb-4">
          Built for Taylor — fast recipe lookup by ingredient.
        </footer>
      </div>
    </div>
  )
}
