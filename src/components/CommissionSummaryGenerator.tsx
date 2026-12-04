import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { NumberInput } from "@/components/ui/number-input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { useToast } from "@/hooks/use-toast"
import { FileText, Download, Calendar as CalendarIcon, Building2, User, DollarSign, Calculator, MapPin, AlertCircle, Plus, Trash2 } from "lucide-react"
import { format, subDays, startOfMonth, endOfMonth, subMonths } from "date-fns"
import { cn, formatCurrency } from "@/lib/utils"
import { generatePDFFromHTML } from "@/utils/pdfGenerator"
import { sanitizeForHTML } from "@/utils/htmlSanitize"
import { useLocations } from "@/hooks/useLocationsDB"
import { addRevenueExpense } from "@/hooks/useRevenueEntriesDB"
import { useAuth } from "@/contexts/AuthContext"
import { useAppSettings } from "@/contexts/AppSettingsContext"
import { Link } from "react-router-dom"

interface LocationData {
  locationId: string
  name: string
  contactPerson: string
  totalRevenue: number
  commissionPercentage: number
  commissionAmount: number
  startDate: Date | undefined
  endDate: Date | undefined
  machineCount: number
  notes: string
}

interface MachineRow {
  id: string
  name: string
  revenue: number
  rate: number
}

type EntryMode = "total" | "machines"

const newRow = (name = "", rate = 0): MachineRow => ({
  id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
  name,
  revenue: 0,
  rate,
})

export function CommissionSummaryGenerator() {
  const { toast } = useToast()
  const { user } = useAuth()
  const { settings: appSettings, isLoaded: settingsLoaded } = useAppSettings()
  const { activeLocations, getLocationById, isLoaded, addCommissionSummary } = useLocations()
  const [showRevenue, setShowRevenue] = useState(true)
  const [includePromo, setIncludePromo] = useState(appSettings.promoEnabled)

  useEffect(() => {
    if (settingsLoaded) setIncludePromo(appSettings.promoEnabled)
  }, [settingsLoaded, appSettings.promoEnabled])

  const [entryMode, setEntryMode] = useState<EntryMode>("total")
  const [rows, setRows] = useState<MachineRow[]>([newRow()])
  const [locationData, setLocationData] = useState<LocationData>({
    locationId: "",
    name: "",
    contactPerson: "",
    totalRevenue: 0,
    commissionPercentage: 0,
    commissionAmount: 0,
    startDate: undefined,
    endDate: undefined,
    machineCount: 1,
    notes: ""
  })

  // Build machine rows from a saved location's machines
  const seedRowsFromLocation = (locationId: string): MachineRow[] => {
    const location = getLocationById(locationId)
    if (!location) return [newRow()]
    const seeded: MachineRow[] = []
    location.machines.forEach((m) => {
      const count = Math.max(1, m.count || 1)
      for (let i = 0; i < count; i++) {
        const label = m.customLabel || m.label
        seeded.push(newRow(count > 1 ? `${label} #${i + 1}` : label, m.commissionRate ?? location.commissionRate ?? 0))
      }
    })
    return seeded.length > 0 ? seeded : [newRow("", location.commissionRate || 0)]
  }

  // When a location is selected, populate the form fields
  const handleLocationSelect = (locationId: string) => {
    const location = getLocationById(locationId)
    if (!location) return
    setLocationData(prev => ({
      ...prev,
      locationId: location.id,
      name: location.name,
      contactPerson: location.contactPerson,
      machineCount: location.machineCount,
      commissionPercentage: location.commissionRate,
      commissionAmount: (prev.totalRevenue * location.commissionRate) / 100
    }))
    setRows(seedRowsFromLocation(location.id))
  }

  const updateCommissionFromPercentage = (revenue: number, percentage: number) => {
    const calculatedAmount = (revenue * percentage) / 100
    setLocationData(prev => ({ 
      ...prev, 
      totalRevenue: revenue,
      commissionPercentage: percentage,
      commissionAmount: calculatedAmount 
    }))
  }

  // --- Per-machine helpers ---
  const rowCommission = (r: MachineRow) => (r.revenue * r.rate) / 100
  const rowsRevenue = rows.reduce((sum, r) => sum + (r.revenue || 0), 0)
  const rowsCommission = rows.reduce((sum, r) => sum + rowCommission(r), 0)
  const blendedRate = rowsRevenue > 0 ? (rowsCommission / rowsRevenue) * 100 : 0

  const updateRow = (id: string, patch: Partial<MachineRow>) => {
    setRows(prev => prev.map(r => (r.id === id ? { ...r, ...patch } : r)))
  }

  const removeRow = (id: string) => {
    setRows(prev => (prev.length > 1 ? prev.filter(r => r.id !== id) : prev))
  }

  const usingMachines = entryMode === "machines"
  const effectiveRevenue = usingMachines ? rowsRevenue : locationData.totalRevenue
  const effectiveRate = usingMachines ? blendedRate : locationData.commissionPercentage
  const effectiveCommission = usingMachines ? rowsCommission : locationData.commissionAmount
  const effectiveMachineCount = usingMachines ? rows.length : locationData.machineCount

  const switchMode = (mode: EntryMode) => {
    if (mode === entryMode) return
    if (mode === "machines") {
      // Seed from the selected location if rows are still untouched
      const untouched = rows.every(r => !r.name && !r.revenue && !r.rate)
      if (untouched && locationData.locationId) {
        setRows(seedRowsFromLocation(locationData.locationId))
      }
    } else {
      // Carry the computed totals into the single-total fields
      setLocationData(prev => ({
        ...prev,
        totalRevenue: rowsRevenue,
        commissionPercentage: Number(blendedRate.toFixed(2)),
        commissionAmount: rowsCommission,
        machineCount: rows.length,
      }))
    }
    setEntryMode(mode)
  }

  // Quick date presets
  const setLastWeek = () => {
    const today = new Date()
    setLocationData(prev => ({
      ...prev,
      startDate: subDays(today, 7),
      endDate: today
    }))
  }

  const setLastMonth = () => {
    const lastMonth = subMonths(new Date(), 1)
    setLocationData(prev => ({
      ...prev,
      startDate: startOfMonth(lastMonth),
      endDate: endOfMonth(lastMonth)
    }))
  }

  const setThisMonth = () => {
    const today = new Date()
    setLocationData(prev => ({
      ...prev,
      startDate: startOfMonth(today),
      endDate: endOfMonth(today)
    }))
  }

  const getFormattedPeriod = () => {
    if (!locationData.startDate || !locationData.endDate) return ""
    return `${format(locationData.startDate, "MMM dd, yyyy")} - ${format(locationData.endDate, "MMM dd, yyyy")}`
  }

  const generatePDF = async () => {
    if (!locationData.name || !locationData.startDate || !locationData.endDate) {
      toast({
        title: "Missing Information",
        description: "Please fill in the location name and select both start and end dates.",
        variant: "destructive"
      })
      return
    }
    
    const currentDate = new Date().toLocaleDateString()
    const periodText = getFormattedPeriod()
    
    // Sanitize user inputs before embedding in HTML
    const safeName = sanitizeForHTML(locationData.name);
    const safeContactPerson = sanitizeForHTML(locationData.contactPerson);
    const safeNotes = sanitizeForHTML(locationData.notes);

    const infoTable = `
        <div style="margin-bottom: 18px;">
          <h2 style="font-size: 17px; margin: 0 0 10px 0; color: #374151; font-weight: 600;">Location Information</h2>
          <table style="width: 100%; border-collapse: collapse;">
            <tr>
              <td style="padding: 7px 0; font-weight: 600; color: #374151; width: 40%; border-bottom: 1px solid #f3f4f6;">Business Name:</td>
              <td style="padding: 7px 0; color: #1f2937; border-bottom: 1px solid #f3f4f6;">${safeName}</td>
            </tr>
            <tr>
              <td style="padding: 7px 0; font-weight: 600; color: #374151; border-bottom: 1px solid #f3f4f6;">Contact Person:</td>
              <td style="padding: 7px 0; color: #1f2937; border-bottom: 1px solid #f3f4f6;">${safeContactPerson || 'N/A'}</td>
            </tr>
            <tr>
              <td style="padding: 7px 0; font-weight: 600; color: #374151; border-bottom: 1px solid #f3f4f6;">Period:</td>
              <td style="padding: 7px 0; color: #1f2937; border-bottom: 1px solid #f3f4f6;">${periodText}</td>
            </tr>
            <tr>
              <td style="padding: 7px 0; font-weight: 600; color: #374151;">Number of Machines:</td>
              <td style="padding: 7px 0; color: #1f2937;">${effectiveMachineCount}</td>
            </tr>
          </table>
        </div>`

    const breakdownRowsHTML = rows
      .filter((r) => r.revenue > 0 || r.rate > 0)
      .map((r) => {
        const label = sanitizeForHTML(r.name || "Machine")
        return `
          <tr>
            <td style="padding: 6px 8px; color: #1f2937; border-bottom: 1px solid #f3f4f6;">${label}</td>
            ${showRevenue ? `<td style="padding: 6px 8px; color: #1f2937; text-align: right; border-bottom: 1px solid #f3f4f6;">${formatCurrency(r.revenue)}</td>` : ""}
            <td style="padding: 6px 8px; color: #1f2937; text-align: right; border-bottom: 1px solid #f3f4f6;">${r.rate}%</td>
            <td style="padding: 6px 8px; color: #1f2937; text-align: right; font-weight: 600; border-bottom: 1px solid #f3f4f6;">${formatCurrency(rowCommission(r))}</td>
          </tr>`
      })
      .join("")

    const breakdownSection = usingMachines ? `
        <div style="margin-bottom: 18px;">
          <h2 style="font-size: 17px; margin: 0 0 8px 0; color: #374151; font-weight: 600;">Commission Breakdown by Machine</h2>
          <table style="width: 100%; border-collapse: collapse; font-size: 14px;">
            <thead>
              <tr style="background: #f9fafb;">
                <th style="padding: 6px 8px; text-align: left; color: #374151; border-bottom: 2px solid #e5e7eb;">Machine</th>
                ${showRevenue ? `<th style="padding: 6px 8px; text-align: right; color: #374151; border-bottom: 2px solid #e5e7eb;">Revenue</th>` : ""}
                <th style="padding: 6px 8px; text-align: right; color: #374151; border-bottom: 2px solid #e5e7eb;">Rate</th>
                <th style="padding: 6px 8px; text-align: right; color: #374151; border-bottom: 2px solid #e5e7eb;">Commission</th>
              </tr>
            </thead>
            <tbody>${breakdownRowsHTML}</tbody>
            <tfoot>
              <tr>
                <td style="padding: 8px 8px; font-weight: 700; color: #1f2937;">Totals</td>
                ${showRevenue ? `<td style="padding: 8px 8px; text-align: right; font-weight: 700; color: #1f2937;">${formatCurrency(effectiveRevenue)}</td>` : ""}
                <td style="padding: 8px 8px; text-align: right; font-weight: 700; color: #1f2937;">${showRevenue ? `${blendedRate.toFixed(1)}%` : "&mdash;"}</td>
                <td style="padding: 8px 8px; text-align: right; font-weight: 700; color: #1f2937;">${formatCurrency(effectiveCommission)}</td>
              </tr>
            </tfoot>
          </table>
        </div>` : ""

    const promoHeadline = sanitizeForHTML(appSettings.promoHeadline || "")
    const promoMessage = sanitizeForHTML(appSettings.promoMessage || "")
    const promoContact = sanitizeForHTML(
      appSettings.promoContact || appSettings.businessPhone || appSettings.businessEmail || ""
    )
    const promoSection = includePromo && promoMessage ? `
        <div style="margin: 18px 0; padding: 14px; border: 2px dashed #22c55e; border-radius: 10px; background: #f0fdf4; text-align: center;">
          ${promoHeadline ? `<p style="margin: 0 0 10px 0; font-size: 16px; font-weight: 700; color: #15803d; text-transform: uppercase; letter-spacing: 1px;">${promoHeadline}</p>` : ""}
          <p style="margin: 0; color: #166534; font-size: 14px; line-height: 1.6;">${promoMessage}</p>
          ${promoContact ? `<p style="margin: 12px 0 0 0; color: #15803d; font-size: 13px; font-weight: 600;">Contact us: ${promoContact}</p>` : ""}
        </div>` : ""

    const footerNote = (label: string) => `
        ${safeNotes ? `
        <div style="margin: 18px 0;">
          <h3 style="font-size: 15px; color: #374151; margin: 0 0 8px 0; font-weight: 600;">Additional Notes</h3>
          <div style="color: #4b5563; line-height: 1.6; margin: 0; padding: 12px; background: #f9fafb; border-radius: 6px; border-left: 4px solid #e5e7eb;">${safeNotes}</div>
        </div>
        ` : ''}

        ${promoSection}


        <div style="margin-top: 22px; padding-top: 12px; border-top: 1px solid #e5e7eb; text-align: center;">
          <p style="color: #9ca3af; font-size: 12px; margin: 0;">
            This commission ${label} was generated by ClawOps Business Dashboard
          </p>
        </div>`

    // Template with revenue shown
    const contentWithRevenue = `
      <div style="font-family: Arial, sans-serif; max-width: 640px; margin: 0 auto; padding: 24px 20px; color: #333; line-height: 1.45;">
        <div style="text-align: center; margin-bottom: 20px; border-bottom: 2px solid #e5e7eb; padding-bottom: 12px;">
          <h1 style="font-size: 28px; margin: 0; color: #1f2937; font-weight: bold;">COMMISSION SUMMARY</h1>
          <p style="color: #6b7280; margin: 6px 0 0 0; font-size: 13px;">Generated on ${currentDate}</p>
        </div>

        ${infoTable}

        ${breakdownSection}

        <div style="text-align: center; margin: 20px 0; padding: 18px; background: #f9fafb; border-radius: 8px;">
          <div style="margin-bottom: 14px;">
            <p style="color: #6b7280; margin: 0; font-size: 14px; text-transform: uppercase; letter-spacing: 1px;">TOTAL REVENUE</p>
            <p style="font-size: 30px; font-weight: bold; margin: 6px 0 0 0; color: #1f2937;">${formatCurrency(effectiveRevenue)}</p>
          </div>

          <div style="background: #dcfce7; padding: 16px; border-radius: 8px; border: 2px solid #22c55e;">
            <p style="color: #15803d; margin: 0; font-size: 14px; text-transform: uppercase; letter-spacing: 1px; font-weight: 600;">COMMISSION PAYMENT</p>
            <p style="font-size: 34px; font-weight: bold; margin: 8px 0 0 0; color: #15803d;">${formatCurrency(effectiveCommission)}</p>
          </div>
        </div>

        ${footerNote("summary")}
      </div>
    `

    // Template without revenue (simplified commission statement)
    const contentWithoutRevenue = `
      <div style="font-family: Arial, sans-serif; max-width: 640px; margin: 0 auto; padding: 24px 20px; color: #333; line-height: 1.45;">
        <div style="text-align: center; margin-bottom: 20px; border-bottom: 2px solid #e5e7eb; padding-bottom: 12px;">
          <h1 style="font-size: 28px; margin: 0; color: #1f2937; font-weight: bold;">COMMISSION STATEMENT</h1>
          <p style="color: #6b7280; margin: 6px 0 0 0; font-size: 13px;">Generated on ${currentDate}</p>
        </div>

        ${infoTable}

        ${breakdownSection}

        <div style="text-align: center; margin: 22px 0;">
          <div style="background: #dcfce7; padding: 26px 24px; border-radius: 12px; border: 2px solid #22c55e;">
            <p style="color: #15803d; margin: 0 0 15px 0; font-size: 16px; text-transform: uppercase; letter-spacing: 1px; font-weight: 600;">COMMISSION PAYMENT</p>
            <p style="font-size: 44px; font-weight: bold; margin: 0 0 10px 0; color: #15803d;">${formatCurrency(effectiveCommission)}</p>
            <p style="color: #16a34a; margin: 0; font-size: 14px;">For the period ${periodText}</p>
          </div>
        </div>

        ${footerNote("statement")}
      </div>
    `

    const content = showRevenue ? contentWithRevenue : contentWithoutRevenue

    const filename = `commission-summary-${locationData.name.replace(/\s+/g, '-').toLowerCase()}-${format(locationData.startDate, 'yyyy-MM-dd')}.pdf`
    
    try {
      // Generate PDF using secure jspdf + html2canvas
      await generatePDFFromHTML(content, {
        filename,
        margin: 12,
        format: 'letter',
        orientation: 'portrait',
        singlePage: true
      })
      
      let savedToLocation = false

      const breakdownNote = usingMachines
        ? rows
            .filter((r) => r.revenue > 0 || r.rate > 0)
            .map((r) => `${r.name || "Machine"}: ${formatCurrency(r.revenue)} @ ${r.rate}% = ${formatCurrency(rowCommission(r))}`)
            .join("; ")
        : ""
      const combinedNotes = [locationData.notes, breakdownNote ? `Breakdown — ${breakdownNote}` : ""]
        .filter(Boolean)
        .join("\n")
      
      // Save commission summary to location if a location was selected
      if (locationData.locationId && locationData.startDate && locationData.endDate) {
        const result = await addCommissionSummary(locationData.locationId, {
          startDate: format(locationData.startDate, "yyyy-MM-dd"),
          endDate: format(locationData.endDate, "yyyy-MM-dd"),
          totalRevenue: effectiveRevenue,
          commissionPercentage: Number(effectiveRate.toFixed(2)),
          commissionAmount: effectiveCommission,
          machineCount: effectiveMachineCount,
          notes: combinedNotes,
          commissionPaid: false,
          commissionPaidAt: null,
        })
        savedToLocation = !!result
      }
      
      // Automatically log the commission as an expense in Revenue Tracker
      // Works whether location is selected or manually entered
      if (user && effectiveCommission > 0 && locationData.startDate && locationData.endDate) {
        await addRevenueExpense(
          user.id,
          locationData.locationId || "manual",
          effectiveCommission,
          "Commission Payout",
          `Commission for ${locationData.name} (${periodText})`,
          locationData.endDate
        )
      }
      
      toast({
        title: "Commission Summary Generated",
        description: savedToLocation 
          ? `PDF created for ${locationData.name} - saved to location and logged as expense`
          : `PDF created for ${locationData.name} - logged as expense`,
      })
    } catch (error) {
      console.error('PDF generation error:', error)
      toast({
        title: "PDF Generation Failed",
        description: "There was an error generating the PDF. Please try again.",
        variant: "destructive"
      })
    }
  }

  const isFormValid = !!locationData.name && !!locationData.startDate && !!locationData.endDate

  if (!isLoaded) {
    return <div className="flex items-center justify-center py-12">Loading...</div>
  }

  return (
    <Card className="border-0 shadow-none bg-transparent">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-xl">
          <FileText className="h-5 w-5 text-primary" />
          Generate Report
        </CardTitle>
        <CardDescription>
          Enter one revenue total, or break it down machine by machine when rates differ
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        
        {/* Quick Location Select */}
        {activeLocations.length > 0 && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <MapPin className="h-4 w-4" />
              Quick Select from Saved Locations
            </div>
            <Select value={locationData.locationId} onValueChange={handleLocationSelect}>
              <SelectTrigger className="h-11">
                <SelectValue placeholder="Select a location to auto-fill details..." />
              </SelectTrigger>
              <SelectContent>
                {activeLocations.map((loc) => (
                  <SelectItem key={loc.id} value={loc.id}>
                    <span className="flex items-center gap-2">
                      <MapPin className="h-3 w-3 text-muted-foreground" />
                      {loc.name}
                      {loc.commissionRate > 0 && (
                        <span className="text-xs text-muted-foreground">({loc.commissionRate}%)</span>
                      )}
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        {activeLocations.length === 0 && (
          <div className="p-4 rounded-xl bg-muted/30 border border-dashed border-muted-foreground/20">
            <div className="flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-muted-foreground mt-0.5" />
              <div>
                <p className="text-sm font-medium">No saved locations</p>
                <p className="text-xs text-muted-foreground mt-1">
                  Add locations in the Location Tracker to quickly fill in details, or enter them manually below.
                </p>
                <Button asChild variant="outline" size="sm" className="mt-3">
                  <Link to="/locations">Go to Locations</Link>
                </Button>
              </div>
            </div>
          </div>
        )}

        <div className="border-t border-border" />
        
        {/* Section 1: Location Info */}
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
            <Building2 className="h-4 w-4" />
            Location Information
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="locationName">Business Name <span className="text-destructive">*</span></Label>
              <Input
                id="locationName"
                placeholder="Enter business name..."
                value={locationData.name}
                onChange={(e) => setLocationData(prev => ({ ...prev, name: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="contactPerson">Contact Person</Label>
              <Input
                id="contactPerson"
                placeholder="Enter contact person..."
                value={locationData.contactPerson}
                onChange={(e) => setLocationData(prev => ({ ...prev, contactPerson: e.target.value }))}
              />
            </div>
          </div>
          {!usingMachines && (
            <div className="space-y-2">
              <Label htmlFor="machineCount">Number of Machines</Label>
              <NumberInput
                id="machineCount"
                min="1"
                className="md:w-1/4"
                value={locationData.machineCount}
                onChange={(e) => setLocationData(prev => ({ ...prev, machineCount: parseInt(e.target.value) || 1 }))}
              />
            </div>
          )}
        </div>

        <div className="border-t border-border" />

        {/* Section 2: Report Period */}
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
            <CalendarIcon className="h-4 w-4" />
            Report Period
          </div>
          
          {/* Quick Date Presets */}
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={setLastWeek}>
              Last 7 Days
            </Button>
            <Button variant="outline" size="sm" onClick={setThisMonth}>
              This Month
            </Button>
            <Button variant="outline" size="sm" onClick={setLastMonth}>
              Last Month
            </Button>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <Label>Start Date <span className="text-destructive">*</span></Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant={"outline"}
                    className={cn(
                      "w-full justify-start text-left font-normal",
                      !locationData.startDate && "text-muted-foreground"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {locationData.startDate ? format(locationData.startDate, "PPP") : <span>Pick start date</span>}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0 bg-popover" align="start">
                  <Calendar
                    mode="single"
                    selected={locationData.startDate}
                    onSelect={(date) => setLocationData(prev => ({ ...prev, startDate: date }))}
                    initialFocus
                    className="pointer-events-auto"
                  />
                </PopoverContent>
              </Popover>
            </div>
            <div className="space-y-2">
              <Label>End Date <span className="text-destructive">*</span></Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant={"outline"}
                    className={cn(
                      "w-full justify-start text-left font-normal",
                      !locationData.endDate && "text-muted-foreground"
                    )}
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {locationData.endDate ? format(locationData.endDate, "PPP") : <span>Pick end date</span>}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0 bg-popover" align="start">
                  <Calendar
                    mode="single"
                    selected={locationData.endDate}
                    onSelect={(date) => setLocationData(prev => ({ ...prev, endDate: date }))}
                    disabled={(date) => locationData.startDate ? date < locationData.startDate : false}
                    initialFocus
                    className="pointer-events-auto"
                  />
                </PopoverContent>
              </Popover>
            </div>
          </div>
        </div>

        <div className="border-t border-border" />

        {/* Section 3: Sales & Commission */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <DollarSign className="h-4 w-4" />
              Sales &amp; Commission
            </div>
            <div className="inline-flex rounded-lg border border-border p-1 bg-muted/30">
              <Button
                type="button"
                variant={entryMode === "total" ? "default" : "ghost"}
                size="sm"
                className="h-8"
                onClick={() => switchMode("total")}
              >
                Single total
              </Button>
              <Button
                type="button"
                variant={entryMode === "machines" ? "default" : "ghost"}
                size="sm"
                className="h-8"
                onClick={() => switchMode("machines")}
              >
                Per machine
              </Button>
            </div>
          </div>

          {/* Toggle for showing revenue on PDF */}
          <div className="flex items-center justify-between p-4 rounded-lg bg-muted/30">
            <div className="space-y-0.5">
              <Label htmlFor="showRevenue">Show revenue on PDF</Label>
              <p className="text-xs text-muted-foreground">
                When disabled, only rates and commission amounts will appear
              </p>
            </div>
            <Switch
              id="showRevenue"
              checked={showRevenue}
              onCheckedChange={setShowRevenue}
            />
          </div>

          {/* Toggle for referral promo */}
          <div className="flex items-center justify-between p-4 rounded-lg bg-muted/30">
            <div className="space-y-0.5">
              <Label htmlFor="includePromo">Include referral promo</Label>
              <p className="text-xs text-muted-foreground">
                {appSettings.promoMessage
                  ? `Prints: "${appSettings.promoHeadline || "Referral offer"}"`
                  : "Set up your promo text in Settings"}
              </p>
            </div>
            <Switch
              id="includePromo"
              checked={includePromo}
              onCheckedChange={setIncludePromo}
            />
          </div>



          {!usingMachines ? (
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="totalRevenue">Total Revenue ($)</Label>
                <NumberInput
                  id="totalRevenue"
                  step="0.01"
                  placeholder="0.00"
                  value={locationData.totalRevenue || ""}
                  onChange={(e) => updateCommissionFromPercentage(parseFloat(e.target.value) || 0, locationData.commissionPercentage)}
                />
                <p className="text-xs text-muted-foreground">Total machine revenue for the period</p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="commissionPercentage">Commission Rate (%)</Label>
                <NumberInput
                  id="commissionPercentage"
                  step="0.1"
                  min="0"
                  max="100"
                  placeholder="0.0"
                  value={locationData.commissionPercentage || ""}
                  onChange={(e) => updateCommissionFromPercentage(locationData.totalRevenue, parseFloat(e.target.value) || 0)}
                />
                <p className="text-xs text-muted-foreground">Location's share of revenue</p>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-xs text-muted-foreground">
                  Enter the sales for each machine — rates seed from each machine's saved commission %
                </p>
                <Button variant="outline" size="sm" onClick={() => setRows(prev => [...prev, newRow()])}>
                  <Plus className="h-4 w-4 mr-1" />
                  Add Row
                </Button>
              </div>

              {/* Header (desktop) */}
              <div className="hidden md:grid grid-cols-[1fr_130px_100px_110px_40px] gap-3 px-1 text-xs font-medium text-muted-foreground">
                <span>Machine</span>
                <span>Revenue ($)</span>
                <span>Rate (%)</span>
                <span className="text-right">Commission</span>
                <span />
              </div>

              <div className="space-y-3">
                {rows.map((row) => (
                  <div
                    key={row.id}
                    className="grid grid-cols-1 md:grid-cols-[1fr_130px_100px_110px_40px] gap-3 items-center rounded-lg border border-border/60 p-3 md:border-0 md:p-0"
                  >
                    <Input
                      placeholder="Machine name (e.g. Boxing Machine)"
                      value={row.name}
                      onChange={(e) => updateRow(row.id, { name: e.target.value })}
                      onKeyDown={(e) => e.stopPropagation()}
                    />
                    <div className="grid grid-cols-2 gap-3 md:contents">
                      <NumberInput
                        step="0.01"
                        min="0"
                        placeholder="0.00"
                        value={row.revenue || ""}
                        onChange={(e) => updateRow(row.id, { revenue: parseFloat(e.target.value) || 0 })}
                      />
                      <NumberInput
                        step="0.1"
                        min="0"
                        max="100"
                        placeholder="0"
                        value={row.rate || ""}
                        onChange={(e) => updateRow(row.id, { rate: parseFloat(e.target.value) || 0 })}
                      />
                    </div>
                    <p className="text-right font-semibold tabular-nums text-primary">
                      {formatCurrency(rowCommission(row))}
                    </p>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="justify-self-end text-muted-foreground hover:text-destructive"
                      onClick={() => removeRow(row.id)}
                      disabled={rows.length === 1}
                      aria-label="Remove machine row"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Live Commission Preview */}
          <div className="rounded-xl bg-gradient-to-br from-primary/10 to-primary/5 border border-primary/20 p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-primary/20 rounded-lg">
                  <Calculator className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Commission to Pay</p>
                  <p className="text-xs text-muted-foreground tabular-nums">
                    {usingMachines
                      ? `${formatCurrency(effectiveRevenue)} revenue · ${blendedRate.toFixed(1)}% blended rate`
                      : locationData.commissionPercentage > 0
                        ? `${locationData.commissionPercentage}% of ${formatCurrency(locationData.totalRevenue)}`
                        : "Enter revenue and rate above"}
                  </p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-3xl font-bold text-primary tabular-nums">
                  {formatCurrency(effectiveCommission)}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="border-t border-border" />

        {/* Section 4: Notes */}
        <div className="space-y-4">
          <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
            <User className="h-4 w-4" />
            Additional Notes
          </div>
          <Textarea
            id="notes"
            placeholder="Add any additional information or notes for this report..."
            value={locationData.notes}
            onChange={(e) => setLocationData(prev => ({ ...prev, notes: e.target.value }))}
            rows={3}
            className="resize-none"
          />
        </div>

        {/* Generate Button */}
        <Button 
          onClick={generatePDF}
          className="w-full h-12 text-base"
          disabled={!isFormValid}
        >
          <Download className="h-5 w-5 mr-2" />
          Generate Commission Summary PDF
        </Button>
      </CardContent>
    </Card>
  )
}
