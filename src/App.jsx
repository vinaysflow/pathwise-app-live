import { useState } from 'react'

function App() {
  const [message, setMessage] = useState('MyPathWiz - Ready for Migration')

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl p-8 max-w-2xl w-full">
        <div className="text-center">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            🎓 {message}
          </h1>
          <p className="text-gray-600 mb-6">
            Modern React + Vite + Tailwind setup is ready!
          </p>
          <div className="space-y-4 text-left bg-gray-50 p-6 rounded-lg">
            <h2 className="font-semibold text-lg text-gray-900">✅ What's Set Up:</h2>
            <ul className="space-y-2 text-gray-700">
              <li>• React 18 with proper build system</li>
              <li>• Vite for fast development</li>
              <li>• Tailwind CSS (no more CDN warnings!)</li>
              <li>• Testing framework ready</li>
              <li>• Supabase integration ready</li>
              <li>• Mobile-optimized styles</li>
            </ul>
            <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
              <p className="text-sm text-blue-900">
                <strong>Next Step:</strong> Use Claude Code to migrate your 17K lines of code 
                into proper React components!
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default App
