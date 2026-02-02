'use client'

import { useState } from 'react'

interface InvoiceItem {
  description: string
  quantity: number
  rate: number
}

interface InvoiceData {
  invoiceNumber: string
  date: string
  dueDate: string
  fromName: string
  fromEmail: string
  fromAddress: string
  toName: string
  toEmail: string
  toAddress: string
  items: InvoiceItem[]
  notes: string
  currency: string
}

const defaultInvoice: InvoiceData = {
  invoiceNumber: `INV-${Date.now().toString().slice(-6)}`,
  date: new Date().toISOString().split('T')[0],
  dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
  fromName: '',
  fromEmail: '',
  fromAddress: '',
  toName: '',
  toEmail: '',
  toAddress: '',
  items: [{ description: '', quantity: 1, rate: 0 }],
  notes: '',
  currency: 'USD'
}

const currencies: Record<string, string> = {
  USD: '$',
  EUR: '€',
  GBP: '£',
  BRL: 'R$',
  JPY: '¥',
}

export default function Home() {
  const [invoice, setInvoice] = useState<InvoiceData>(defaultInvoice)
  const [aiPrompt, setAiPrompt] = useState('')
  const [isGenerating, setIsGenerating] = useState(false)
  const [showPreview, setShowPreview] = useState(false)

  const updateInvoice = (field: keyof InvoiceData, value: any) => {
    setInvoice(prev => ({ ...prev, [field]: value }))
  }

  const addItem = () => {
    setInvoice(prev => ({
      ...prev,
      items: [...prev.items, { description: '', quantity: 1, rate: 0 }]
    }))
  }

  const updateItem = (index: number, field: keyof InvoiceItem, value: any) => {
    setInvoice(prev => ({
      ...prev,
      items: prev.items.map((item, i) => 
        i === index ? { ...item, [field]: value } : item
      )
    }))
  }

  const removeItem = (index: number) => {
    setInvoice(prev => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== index)
    }))
  }

  const subtotal = invoice.items.reduce((sum, item) => sum + (item.quantity * item.rate), 0)
  const currencySymbol = currencies[invoice.currency] || '$'

  const generateWithAI = async () => {
    if (!aiPrompt.trim()) return
    
    setIsGenerating(true)
    try {
      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: aiPrompt })
      })
      
      if (response.ok) {
        const data = await response.json()
        if (data.invoice) {
          setInvoice(prev => ({ ...prev, ...data.invoice }))
        }
      }
    } catch (error) {
      console.error('AI generation failed:', error)
    } finally {
      setIsGenerating(false)
    }
  }

  const downloadPDF = async () => {
    const { jsPDF } = await import('jspdf')
    const doc = new jsPDF()
    
    // Header
    doc.setFontSize(24)
    doc.setTextColor(30, 58, 138)
    doc.text('INVOICE', 20, 25)
    
    doc.setFontSize(10)
    doc.setTextColor(100, 100, 100)
    doc.text(`#${invoice.invoiceNumber}`, 20, 32)
    doc.text(`Date: ${invoice.date}`, 150, 20)
    doc.text(`Due: ${invoice.dueDate}`, 150, 26)
    
    // From section
    doc.setFontSize(12)
    doc.setTextColor(0, 0, 0)
    doc.text('From:', 20, 50)
    doc.setFontSize(10)
    doc.text(invoice.fromName || 'Your Name', 20, 57)
    doc.text(invoice.fromEmail || 'email@example.com', 20, 63)
    const fromLines = (invoice.fromAddress || 'Your Address').split('\n')
    fromLines.forEach((line, i) => doc.text(line, 20, 69 + (i * 5)))
    
    // To section
    doc.setFontSize(12)
    doc.text('Bill To:', 120, 50)
    doc.setFontSize(10)
    doc.text(invoice.toName || 'Client Name', 120, 57)
    doc.text(invoice.toEmail || 'client@example.com', 120, 63)
    const toLines = (invoice.toAddress || 'Client Address').split('\n')
    toLines.forEach((line, i) => doc.text(line, 120, 69 + (i * 5)))
    
    // Items table header
    let y = 100
    doc.setFillColor(30, 58, 138)
    doc.rect(20, y, 170, 8, 'F')
    doc.setTextColor(255, 255, 255)
    doc.setFontSize(10)
    doc.text('Description', 25, y + 5.5)
    doc.text('Qty', 120, y + 5.5)
    doc.text('Rate', 140, y + 5.5)
    doc.text('Amount', 165, y + 5.5)
    
    // Items
    y += 12
    doc.setTextColor(0, 0, 0)
    invoice.items.forEach((item) => {
      doc.text(item.description || 'Service', 25, y)
      doc.text(item.quantity.toString(), 120, y)
      doc.text(`${currencySymbol}${item.rate.toFixed(2)}`, 140, y)
      doc.text(`${currencySymbol}${(item.quantity * item.rate).toFixed(2)}`, 165, y)
      y += 8
    })
    
    // Total
    y += 10
    doc.setDrawColor(200, 200, 200)
    doc.line(120, y, 190, y)
    y += 8
    doc.setFontSize(12)
    doc.setFont('helvetica', 'bold')
    doc.text('Total:', 140, y)
    doc.text(`${currencySymbol}${subtotal.toFixed(2)}`, 165, y)
    
    // Notes
    if (invoice.notes) {
      y += 20
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(10)
      doc.text('Notes:', 20, y)
      y += 6
      doc.setTextColor(100, 100, 100)
      const noteLines = doc.splitTextToSize(invoice.notes, 170)
      doc.text(noteLines, 20, y)
    }
    
    // Footer
    doc.setFontSize(8)
    doc.setTextColor(150, 150, 150)
    doc.text('Generated with InvoiceCraft AI', 105, 285, { align: 'center' })
    
    doc.save(`invoice-${invoice.invoiceNumber}.pdf`)
  }

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-2xl">🧾</span>
            <h1 className="text-xl font-bold text-slate-800">InvoiceCraft AI</h1>
          </div>
          <div className="flex gap-3">
            <button
              onClick={() => setShowPreview(!showPreview)}
              className="px-4 py-2 text-slate-600 hover:text-slate-800 font-medium"
            >
              {showPreview ? 'Edit' : 'Preview'}
            </button>
            <button
              onClick={downloadPDF}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium flex items-center gap-2"
            >
              <span>📥</span> Download PDF
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-8">
        {/* AI Assistant */}
        <div className="bg-gradient-to-r from-blue-600 to-indigo-600 rounded-2xl p-6 mb-8 text-white">
          <div className="flex items-start gap-4">
            <div className="text-4xl">✨</div>
            <div className="flex-1">
              <h2 className="text-lg font-semibold mb-2">AI Assistant</h2>
              <p className="text-blue-100 text-sm mb-4">
                Describe your invoice in plain language and AI will fill it for you
              </p>
              <div className="flex gap-3">
                <input
                  type="text"
                  value={aiPrompt}
                  onChange={(e) => setAiPrompt(e.target.value)}
                  placeholder="e.g., Invoice for John Smith, web design project, $2500, due in 30 days"
                  className="flex-1 px-4 py-3 rounded-lg text-slate-800 placeholder:text-slate-400"
                  onKeyDown={(e) => e.key === 'Enter' && generateWithAI()}
                />
                <button
                  onClick={generateWithAI}
                  disabled={isGenerating}
                  className="px-6 py-3 bg-white text-blue-600 rounded-lg font-semibold hover:bg-blue-50 disabled:opacity-50"
                >
                  {isGenerating ? 'Generating...' : 'Generate'}
                </button>
              </div>
            </div>
          </div>
        </div>

        {showPreview ? (
          /* Invoice Preview */
          <div className="bg-white rounded-2xl shadow-lg p-8 max-w-3xl mx-auto">
            <div className="flex justify-between items-start mb-8">
              <div>
                <h2 className="text-3xl font-bold text-blue-800">INVOICE</h2>
                <p className="text-slate-500">#{invoice.invoiceNumber}</p>
              </div>
              <div className="text-right text-sm text-slate-600">
                <p>Date: {invoice.date}</p>
                <p>Due: {invoice.dueDate}</p>
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-8 mb-8">
              <div>
                <h3 className="font-semibold text-slate-700 mb-2">From</h3>
                <p className="font-medium">{invoice.fromName || 'Your Name'}</p>
                <p className="text-slate-600">{invoice.fromEmail || 'your@email.com'}</p>
                <p className="text-slate-600 whitespace-pre-line">{invoice.fromAddress || 'Your Address'}</p>
              </div>
              <div>
                <h3 className="font-semibold text-slate-700 mb-2">Bill To</h3>
                <p className="font-medium">{invoice.toName || 'Client Name'}</p>
                <p className="text-slate-600">{invoice.toEmail || 'client@email.com'}</p>
                <p className="text-slate-600 whitespace-pre-line">{invoice.toAddress || 'Client Address'}</p>
              </div>
            </div>

            <table className="w-full mb-8">
              <thead>
                <tr className="bg-blue-800 text-white">
                  <th className="text-left py-3 px-4 rounded-l-lg">Description</th>
                  <th className="text-center py-3 px-4">Qty</th>
                  <th className="text-right py-3 px-4">Rate</th>
                  <th className="text-right py-3 px-4 rounded-r-lg">Amount</th>
                </tr>
              </thead>
              <tbody>
                {invoice.items.map((item, index) => (
                  <tr key={index} className="border-b border-slate-100">
                    <td className="py-3 px-4">{item.description || 'Service'}</td>
                    <td className="py-3 px-4 text-center">{item.quantity}</td>
                    <td className="py-3 px-4 text-right">{currencySymbol}{item.rate.toFixed(2)}</td>
                    <td className="py-3 px-4 text-right">{currencySymbol}{(item.quantity * item.rate).toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="flex justify-end mb-8">
              <div className="text-right">
                <div className="text-2xl font-bold text-blue-800">
                  Total: {currencySymbol}{subtotal.toFixed(2)}
                </div>
              </div>
            </div>

            {invoice.notes && (
              <div className="border-t border-slate-200 pt-4">
                <h3 className="font-semibold text-slate-700 mb-2">Notes</h3>
                <p className="text-slate-600 whitespace-pre-line">{invoice.notes}</p>
              </div>
            )}
          </div>
        ) : (
          /* Invoice Form */
          <div className="grid lg:grid-cols-2 gap-8">
            {/* Left Column - Details */}
            <div className="space-y-6">
              {/* Invoice Info */}
              <div className="bg-white rounded-xl p-6 shadow-sm">
                <h3 className="font-semibold text-slate-800 mb-4">Invoice Details</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-600 mb-1">Invoice #</label>
                    <input
                      type="text"
                      value={invoice.invoiceNumber}
                      onChange={(e) => updateInvoice('invoiceNumber', e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-600 mb-1">Currency</label>
                    <select
                      value={invoice.currency}
                      onChange={(e) => updateInvoice('currency', e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      {Object.entries(currencies).map(([code, symbol]) => (
                        <option key={code} value={code}>{code} ({symbol})</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-600 mb-1">Date</label>
                    <input
                      type="date"
                      value={invoice.date}
                      onChange={(e) => updateInvoice('date', e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-600 mb-1">Due Date</label>
                    <input
                      type="date"
                      value={invoice.dueDate}
                      onChange={(e) => updateInvoice('dueDate', e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                </div>
              </div>

              {/* From */}
              <div className="bg-white rounded-xl p-6 shadow-sm">
                <h3 className="font-semibold text-slate-800 mb-4">From (Your Info)</h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-600 mb-1">Name / Business</label>
                    <input
                      type="text"
                      value={invoice.fromName}
                      onChange={(e) => updateInvoice('fromName', e.target.value)}
                      placeholder="Your name or business name"
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-600 mb-1">Email</label>
                    <input
                      type="email"
                      value={invoice.fromEmail}
                      onChange={(e) => updateInvoice('fromEmail', e.target.value)}
                      placeholder="your@email.com"
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-600 mb-1">Address</label>
                    <textarea
                      value={invoice.fromAddress}
                      onChange={(e) => updateInvoice('fromAddress', e.target.value)}
                      placeholder="Street, City, Country"
                      rows={2}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                </div>
              </div>

              {/* To */}
              <div className="bg-white rounded-xl p-6 shadow-sm">
                <h3 className="font-semibold text-slate-800 mb-4">Bill To (Client)</h3>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-600 mb-1">Name / Business</label>
                    <input
                      type="text"
                      value={invoice.toName}
                      onChange={(e) => updateInvoice('toName', e.target.value)}
                      placeholder="Client name or business"
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-600 mb-1">Email</label>
                    <input
                      type="email"
                      value={invoice.toEmail}
                      onChange={(e) => updateInvoice('toEmail', e.target.value)}
                      placeholder="client@email.com"
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-600 mb-1">Address</label>
                    <textarea
                      value={invoice.toAddress}
                      onChange={(e) => updateInvoice('toAddress', e.target.value)}
                      placeholder="Street, City, Country"
                      rows={2}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column - Items & Notes */}
            <div className="space-y-6">
              {/* Items */}
              <div className="bg-white rounded-xl p-6 shadow-sm">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="font-semibold text-slate-800">Items</h3>
                  <button
                    onClick={addItem}
                    className="text-blue-600 hover:text-blue-700 font-medium text-sm flex items-center gap-1"
                  >
                    <span>+</span> Add Item
                  </button>
                </div>
                <div className="space-y-4">
                  {invoice.items.map((item, index) => (
                    <div key={index} className="p-4 bg-slate-50 rounded-lg">
                      <div className="flex justify-between mb-3">
                        <span className="text-sm font-medium text-slate-500">Item {index + 1}</span>
                        {invoice.items.length > 1 && (
                          <button
                            onClick={() => removeItem(index)}
                            className="text-red-500 hover:text-red-600 text-sm"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                      <div className="space-y-3">
                        <input
                          type="text"
                          value={item.description}
                          onChange={(e) => updateItem(index, 'description', e.target.value)}
                          placeholder="Description (e.g., Web Design Services)"
                          className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="block text-xs text-slate-500 mb-1">Quantity</label>
                            <input
                              type="number"
                              min="1"
                              value={item.quantity}
                              onChange={(e) => updateItem(index, 'quantity', parseInt(e.target.value) || 1)}
                              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            />
                          </div>
                          <div>
                            <label className="block text-xs text-slate-500 mb-1">Rate ({currencySymbol})</label>
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              value={item.rate}
                              onChange={(e) => updateItem(index, 'rate', parseFloat(e.target.value) || 0)}
                              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            />
                          </div>
                        </div>
                        <div className="text-right text-sm font-medium text-slate-600">
                          Subtotal: {currencySymbol}{(item.quantity * item.rate).toFixed(2)}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="mt-6 pt-4 border-t border-slate-200">
                  <div className="flex justify-between items-center">
                    <span className="text-lg font-semibold text-slate-800">Total</span>
                    <span className="text-2xl font-bold text-blue-600">{currencySymbol}{subtotal.toFixed(2)}</span>
                  </div>
                </div>
              </div>

              {/* Notes */}
              <div className="bg-white rounded-xl p-6 shadow-sm">
                <h3 className="font-semibold text-slate-800 mb-4">Notes / Terms</h3>
                <textarea
                  value={invoice.notes}
                  onChange={(e) => updateInvoice('notes', e.target.value)}
                  placeholder="Payment terms, bank details, thank you message..."
                  rows={4}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              {/* Quick Actions */}
              <div className="bg-gradient-to-br from-slate-800 to-slate-900 rounded-xl p-6 text-white">
                <h3 className="font-semibold mb-4">Quick Actions</h3>
                <div className="space-y-3">
                  <button
                    onClick={() => setShowPreview(true)}
                    className="w-full py-3 bg-white/10 hover:bg-white/20 rounded-lg font-medium transition"
                  >
                    👁️ Preview Invoice
                  </button>
                  <button
                    onClick={downloadPDF}
                    className="w-full py-3 bg-blue-600 hover:bg-blue-700 rounded-lg font-medium transition"
                  >
                    📥 Download PDF
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="mt-12 py-8 border-t border-slate-200 bg-white">
        <div className="max-w-7xl mx-auto px-4 text-center text-slate-500 text-sm">
          <p>Made with ✨ by InvoiceCraft AI</p>
          <p className="mt-1">Free invoice generator for freelancers and small businesses</p>
        </div>
      </footer>
    </div>
  )
}
