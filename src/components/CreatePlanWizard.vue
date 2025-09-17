<template>
  <teleport to="body">
    <transition name="fade">
      <div v-if="open" class="overlay" @keydown.esc="handleClose" tabindex="-1">
        <div class="modal" role="dialog" aria-modal="true" aria-label="Create Plan">
          <!-- Header -->
          <div class="modal-header">
            <div class="title-wrap">
              <div class="avatar">
                <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
                  <path fill="currentColor" d="M3 17v-2l6-6 4 4 5-5 3 3-8 8-4-4-6 6v-4z"/>
                </svg>
              </div>
              <div class="plan-name">
                <input
                  class="title-input"
                  v-model.trim="state.meta.name"
                  placeholder="Plan name"
                  :disabled="currentStep !== 0"
                />
                <button v-if="currentStep === 0" class="gear" @click="advancedOpen = !advancedOpen" aria-label="Advanced">⚙️</button>
              </div>
            </div>

            <div class="progress"><div class="bar" :style="{ width: progressPct + '%' }"></div></div>
            <div class="step-chip">{{ steps[currentStep].label.toUpperCase() }}</div>
          </div>

          <!-- Body -->
          <div class="modal-body">
            <!-- STEP 0 -->
            <section v-if="isStep('intro')" class="section">
              <h2 class="h2">Let’s make a plan.</h2>
              <p class="muted">We’ll capture the key inputs for projections. You can change them later.</p>
              <div class="intro-grid">
                <label class="toggle"><input type="checkbox" v-model="state.meta.neverShowIntro" /> <span>Never show this again</span></label>
                <button class="link" @click="skipToPlan">Skip to Plan</button>
              </div>
            </section>

            <!-- STEP 1: Milestones -->
            <section v-else-if="isStep('milestones')" class="section">
              <h2 class="h2">First, set a few milestones.</h2>
              <p class="muted">Choose target ages/dates for retirement and other events.</p>

              <div class="list">
                <MilestoneRow icon="🏝️" label="Your Retirement"         :row="state.milestones.yourRetire"   @update="v => state.milestones.yourRetire = v" />
                <MilestoneRow icon="🏝️" label="Spouse's Retirement"      :row="state.milestones.spouseRetire" @update="v => state.milestones.spouseRetire = v" />
                <MilestoneRow icon="🫀"  label="Your Life Expectancy"     :row="state.milestones.yourLife"     @update="v => state.milestones.yourLife = v" />
                <MilestoneRow icon="🫀"  label="Spouse's Life Expectancy" :row="state.milestones.spouseLife"   @update="v => state.milestones.spouseLife = v" />
                <MilestoneRow icon="🏳️" label="Financial Independence"   :row="state.milestones.fi" mode="metric" metric-label="Net Worth ≥ (X × Total Expenses)" @update="v => state.milestones.fi = v" />
              </div>
            </section>

            <!-- STEP 2: Assumptions -->
            <section v-else-if="isStep('assumptions')" class="section">
              <h2 class="h2">Next, plug in a few assumptions.</h2>
              <div class="tabs">
                <button :class="['tab', tabAssumptions === 'fixed' && 'active']" @click="tabAssumptions = 'fixed'">Fixed Rates</button>
                <button :class="['tab', tabAssumptions === 'historical' && 'active']" @click="tabAssumptions = 'historical'">Historical</button>
                <button :class="['tab', tabAssumptions === 'advanced' && 'active']" @click="tabAssumptions = 'advanced'">Advanced</button>
              </div>

              <div v-if="tabAssumptions === 'fixed' " class="grid">
                <LabeledNumber v-model.number="state.assumptions.growth"   label="Investment Growth Rate" suffix="%" step="0.1" />
                <LabeledNumber v-model.number="state.assumptions.dividend" label="Dividend Yield"         suffix="%" step="0.1" />
                <LabeledNumber v-model.number="state.assumptions.inflation"label="Inflation"              suffix="%" step="0.1" />
                <div class="stat"><div class="stat-label">Real Rate of Return</div><div class="stat-value">{{ realRate.toFixed(2) }}%</div></div>
              </div>
              <div v-else-if="tabAssumptions === 'historical'" class="muted">Use historical presets (coming later). Using fixed rates for now.</div>
              <div v-else class="muted">Advanced assumptions (volatility, correlations) can be added later.</div>
            </section>

            <!-- STEP 3: Income -->
            <section v-else-if="isStep('income')" class="section">
              <h2 class="h2">Sources of Income</h2>
              <p class="muted">Add income streams you expect (salary, rental, pension, etc.).</p>
              <RowEditor add-label="Add Income" :schema="incomeSchema" :rows="state.income"
                         @add="r => state.income.push(r)" @remove="i => state.income.splice(i,1)" @update="(i,r) => state.income[i] = r"/>
              <div class="total-line"><div>Total Monthly Income</div><div class="mono">{{ fmtCurrency(totalMonthlyIncome) }}</div></div>
            </section>

            <!-- STEP 4: Cash Flow Priorities -->
            <section v-else-if="isStep('priorities')" class="section">
              <h2 class="h2">Cash Flow Priorities</h2>
              <p class="muted">Where should extra cash go? (Emergency fund, debt, invest…)</p>
              <RowEditor add-label="Add Priority" :schema="prioritySchema" :rows="state.priorities"
                         @add="r => state.priorities.push(r)" @remove="i => state.priorities.splice(i,1)" @update="(i,r) => state.priorities[i] = r"/>
              <div class="hint muted">Default: “Save anything left over.” You can reorder later.</div>
            </section>

            <!-- STEP 5: Expenses -->
            <section v-else-if="isStep('expenses')" class="section">
              <h2 class="h2">Expenses</h2>
              <p class="muted">Recurring or one-time expenses (exclude mortgages; use Real Assets next).</p>
              <RowEditor add-label="Add Expense" :schema="expenseSchema" :rows="state.expenses"
                         @add="r => state.expenses.push(r)" @remove="i => state.expenses.splice(i,1)" @update="(i,r) => state.expenses[i] = r"/>
            </section>

            <!-- STEP 6: Real Assets -->
            <section v-else-if="isStep('assets')" class="section">
              <h2 class="h2">Real Assets</h2>
              <p class="muted">Houses, cars, or other financed assets and how they change over time.</p>
              <RowEditor add-label="Add Asset" :schema="realAssetSchema" :rows="state.realAssets"
                         @add="r => state.realAssets.push(r)" @remove="i => state.realAssets.splice(i,1)" @update="(i,r) => state.realAssets[i] = r"/>
            </section>

            <!-- STEP 7: Taxes -->
            <section v-else-if="isStep('taxes')" class="section">
              <h2 class="h2">Tax Calculations</h2>
              <p class="muted">Choose how taxes are handled. You can refine in detail later.</p>
              <div class="grid">
                <LabeledSelect v-model="state.taxes.filingStatus" :options="filingStatuses" label="Filing Status" />
                <LabeledNumber v-model.number="state.taxes.ordinaryRate" label="Ordinary Income Tax (Effective)" suffix="%" step="0.1" />
                <LabeledNumber v-model.number="state.taxes.capGainsRate" label="Capital Gains Tax (Effective)" suffix="%" step="0.1" />
                <LabeledSelect v-model="state.taxes.dividendTreatment" :options="dividendOpts" label="Dividend Treatment" />
                <LabeledSelect v-model="state.taxes.finTx" :options="finTxOpts" label="Financial Transaction Tax" />
                <LabeledSelect v-model="state.taxes.wealthTax" :options="wealthOpts" label="Wealth Tax" />
                <LabeledText  v-model="state.taxes.withholding" label="Tax Withholding" placeholder="e.g., Tax-Deferred: 20%, Taxable: 10%" />
              </div>
            </section>
          </div>

          <!-- Footer -->
          <div class="modal-footer">
            <button class="btn ghost" @click="back" :disabled="currentStep === 0">Back</button>
            <div class="spacer"></div>
            <button v-if="currentStep < steps.length - 1" class="btn primary" :disabled="!stepValid" @click="next">Continue</button>
            <button v-else class="btn confirm" :disabled="!stepValid" @click="confirm">Confirm</button>
          </div>
        </div>
      </div>
    </transition>
  </teleport>
</template>

<script setup>
import { defineComponent, reactive, ref, computed, watch, onMounted, h } from 'vue'

/* v-model open/close */
const props = defineProps({ modelValue: { type: Boolean, default: false } })
const emit  = defineEmits(['update:modelValue','submit','close'])
const open = ref(props.modelValue)
watch(() => props.modelValue, v => open.value = v)
function setOpen(v){ emit('update:modelValue', v); open.value = v }
function handleClose(){ setOpen(false); emit('close') }

/* Steps */
const steps = [
  { key: 'intro',       label: 'New Plan' },
  { key: 'milestones',  label: 'Milestones' },
  { key: 'assumptions', label: 'Assumptions' },
  { key: 'income',      label: 'Income' },
  { key: 'priorities',  label: 'Cash Flow Priorities' },
  { key: 'expenses',    label: 'Expenses' },
  { key: 'assets',      label: 'Real Assets' },
  { key: 'taxes',       label: 'Tax Calculations' }
]
const currentStep = ref(0)
const isStep = k => steps[currentStep.value].key === k
const progressPct = computed(() => Math.round((currentStep.value / (steps.length - 1)) * 100))
function next(){ if (currentStep.value < steps.length - 1) currentStep.value++ }
function back(){ if (currentStep.value > 0) currentStep.value-- }
function skipToPlan(){ currentStep.value = steps.length - 1 }

/* State */
const state = reactive({
  meta: { name: '', neverShowIntro: false },
  milestones: {
    yourRetire:   { mode: 'atDate', date: yyyyMM(),     age: 60 },
    spouseRetire: { mode: 'atDate', date: yyyyMM(36),   age: 60 },
    yourLife:     { mode: 'atYear', year: new Date().getFullYear() + 40, age: 85 },
    spouseLife:   { mode: 'atYear', year: new Date().getFullYear() + 43, age: 85 },
    fi:           { mode: 'metric', multiple: 25 }
  },
  assumptions: { growth: 6, dividend: 2.5, inflation: 3 },
  income: [],
  priorities: [{ label: 'Save anything left over', type: 'savings' }],
  expenses: [],
  realAssets: [],
  taxes: {
    filingStatus: 'joint',
    ordinaryRate: 30,
    capGainsRate: 15,
    dividendTreatment: 'stocks_cap_gains_bonds_income',
    finTx: 'none',
    wealthTax: 'none',
    withholding: 'Tax-Deferred: 20%, Taxable: 10%'
  }
})

/* Derived + validation */
const realRate = computed(() => Math.max(0, (state.assumptions.growth + state.assumptions.dividend) - state.assumptions.inflation))
const totalMonthlyIncome = computed(() =>
  state.income.reduce((s,r)=> s + toNumber(r.amount) * (r.cadence === 'annual' ? 1/12 : 1), 0)
)
const stepValid = computed(() => {
  switch (steps[currentStep.value].key) {
    case 'assumptions': return isNum(state.assumptions.growth) && isNum(state.assumptions.inflation)
    case 'income':      return state.income.every(r => r.label && isNum(r.amount))
    case 'priorities':  return state.priorities.length > 0
    case 'expenses':    return state.expenses.every(r => r.label && isNum(r.amount))
    case 'assets':      return state.realAssets.every(r => r.label && isNum(r.value))
    case 'taxes':       return ['single','joint','hoh','separate'].includes(state.taxes.filingStatus)
    default:            return true
  }
})
function confirm() {
  // Safe clone (works even if structuredClone is unavailable)
  const payload = (typeof structuredClone === 'function')
    ? structuredClone(state)
    : JSON.parse(JSON.stringify(state))

  emit('submit', payload)
  handleClose()
}

/* Local UI options/schemas */
const tabAssumptions = ref('fixed')
const filingStatuses = [
  { value: 'single', label: 'Single' }, { value: 'joint', label: 'Joint' },
  { value: 'hoh', label: 'Head of Household' }, { value: 'separate', label: 'Married Filing Separately' }
]
const dividendOpts = [
  { value: 'stocks_cap_gains_bonds_income', label: 'Stock: Cap. Gains, Bonds: Income' },
  { value: 'all_income', label: 'All as ordinary income' },
  { value: 'all_cap_gains', label: 'All as capital gains' }
]
const finTxOpts = [ { value:'none', label:'None' }, { value:'low', label:'Low' }, { value:'high', label:'High' } ]
const wealthOpts = [ { value:'none', label:'None' }, { value:'modest', label:'Modest' }, { value:'aggressive', label:'Aggressive' } ]

const incomeSchema = [
  { key:'label', type:'text',   label:'Label',  placeholder:'Salary, Rental, Pension' },
  { key:'amount',type:'number', label:'Amount', suffix:'$', min:0, step:1 },
  { key:'cadence',type:'select',label:'Cadence',options:[{value:'monthly',label:'Monthly'},{value:'annual',label:'Annual'}] }
]
const prioritySchema = [
  { key:'label', type:'text',   label:'Priority Label', placeholder:'Emergency Fund, Extra Principal, Invest…' },
  { key:'type',  type:'select', label:'Type', options:[{value:'savings',label:'Save Leftover'},{value:'debt',label:'Pay Down Debt'},{value:'invest',label:'Invest'}] }
]
const expenseSchema = [
  { key:'label', type:'text',   label:'Label', placeholder:'Groceries, Utilities, Insurance…' },
  { key:'amount',type:'number', label:'Amount', suffix:'$', min:0, step:1 },
  { key:'cadence',type:'select',label:'Cadence',options:[{value:'monthly',label:'Monthly'},{value:'annual',label:'Annual'},{value:'one_time',label:'One-time'}] }
]
const realAssetSchema = [
  { key:'label', type:'text',   label:'Label', placeholder:'House, Car…' },
  { key:'value', type:'number', label:'Value', suffix:'$', min:0, step:100 },
  { key:'loanApr', type:'number', label:'Loan APR', suffix:'%', step:0.01 },
  { key:'payment', type:'number', label:'Payment', suffix:'$/mo', step:1 }
]

/* Inline subcomponents (defined inside the SAME <script setup>) */
const MilestoneRow = defineComponent({
  name:'MilestoneRow',
  props:{ icon:String, label:String, row:Object, mode:{type:String,default:'date'}, metricLabel:String },
  emits:['update'],
  setup(props,{emit}) {
    const update = patch => emit('update', { ...(props.row||{}), ...patch })
    return () => h('div',{class:'milestone'},[
      h('div',{class:'milestone-left'},[ h('div',{class:'icon'},props.icon), h('div',{class:'mlabel'},props.label) ]),
      props.mode==='metric'
        ? h('div',{class:'metric'},[
            h('div',{class:'metric-label'}, props.metricLabel || 'Metric'),
            h('div',{class:'metric-inputs'},[
              h('input',{class:'input',type:'number',step:'0.1',value:props.row?.multiple??25,onInput:e=>update({multiple:Number(e.target.value)})})
            ])
          ])
        : h('div',{class:'mright'},[
            h('select',{class:'input',value:props.row?.mode??'atDate',onChange:e=>update({mode:e.target.value})},
              [h('option',{value:'atDate'},'At date'),h('option',{value:'atYear'},'At year')]),
            (props.row?.mode??'atDate')==='atDate'
              ? h('input',{class:'input',type:'month',value:props.row?.date,onInput:e=>update({date:e.target.value})})
              : h('input',{class:'input',type:'number',value:props.row?.year,onInput:e=>update({year:Number(e.target.value)})})
          ])
    ])
  }
})

const LabeledNumber = defineComponent({
  name:'LabeledNumber',
  props:{ modelValue:Number, label:String, suffix:String, step:[String,Number] },
  emits:['update:modelValue'],
  setup(p,{emit}){ return () => h('label',{class:'field'},[
    h('div',{class:'lbl'},p.label),
    h('div',{class:'affix'},[
      h('input',{class:'input',type:'number',step:p.step??'1',value:p.modelValue,onInput:e=>emit('update:modelValue',Number(e.target.value))}),
      p.suffix ? h('span',{class:'suffix'},p.suffix) : null
    ])
  ])}
})

const LabeledText = defineComponent({
  name:'LabeledText',
  props:{ modelValue:String, label:String, placeholder:String },
  emits:['update:modelValue'],
  setup(p,{emit}){ return () => h('label',{class:'field'},[
    h('div',{class:'lbl'},p.label),
    h('input',{class:'input',placeholder:p.placeholder||'',value:p.modelValue||'',onInput:e=>emit('update:modelValue',e.target.value)})
  ])}
})

const LabeledSelect = defineComponent({
  name:'LabeledSelect',
  props:{ modelValue:String, label:String, options:Array },
  emits:['update:modelValue'],
  setup(p,{emit}){ return () => h('label',{class:'field'},[
    h('div',{class:'lbl'},p.label),
    h('select',{class:'input',value:p.modelValue,onChange:e=>emit('update:modelValue',e.target.value)},
      (p.options||[]).map(o=>h('option',{value:o.value,selected:o.value===p.modelValue},o.label)))
  ])}
})

const RowEditor = defineComponent({
  name:'RowEditor',
  props:{ rows:Array, schema:Array, addLabel:String },
  emits:['add','remove','update'],
  setup(p,{emit}){
    const draft = reactive({})
    const add = () => {
      const row = {}
      p.schema.forEach(f => row[f.key] = draft[f.key] ?? (f.type==='number'?0:(f.type==='select'?(f.options?.[0]?.value ?? ''):'')))
      emit('add', row)
      p.schema.forEach(f => draft[f.key] = (f.type==='number'? null : ''))
    }
    const set = (i,k,v) => emit('update', i, { ...p.rows[i], [k]: v })
    return () => h('div',{},[
      h('div',{class:'grid'},
        p.schema.map(f => {
          if (f.type==='number') return h(LabeledNumber,{modelValue:draft[f.key],label:f.label,step:f.step,suffix:f.suffix,'onUpdate:modelValue':v=>draft[f.key]=v})
          if (f.type==='select') return h(LabeledSelect,{modelValue:draft[f.key],label:f.label,options:f.options,'onUpdate:modelValue':v=>draft[f.key]=v})
          return h(LabeledText,{modelValue:draft[f.key],label:f.label,placeholder:f.placeholder,'onUpdate:modelValue':v=>draft[f.key]=v})
        }).concat([ h('div',{class:'field'},[ h('div',{class:'lbl'},'\u00A0'), h('button',{class:'btn line',onClick:add},`+ ${p.addLabel||'Add'}`) ]) ])
      ),
      h('div',{class:'rows'},
        (p.rows||[]).map((r,i)=> h('div',{class:'row'},[
          ...p.schema.map(f=>{
            const common={class:'input',value:r[f.key]??''}
            if (f.type==='number') return h('input',{...common,type:'number',step:f.step??1,onInput:e=>set(i,f.key,Number(e.target.value))})
            if (f.type==='select') return h('select',{...common,onChange:e=>set(i,f.key,e.target.value)},(f.options||[]).map(o=>h('option',{value:o.value,selected:o.value===r[f.key]},o.label)))
            return h('input',{...common,placeholder:f.placeholder||'',onInput:e=>set(i,f.key,e.target.value)})
          }),
          h('button',{class:'btn danger',onClick:()=>emit('remove',i)},'Remove')
        ]))
      )
    ])}
})

/* Utils + focus */
function toNumber(v){ const n=Number(v); return isNaN(n)?0:n }
function isNum(v){ return Number.isFinite(Number(v)) }
function yyyyMM(addMonths=0){ const d=new Date(); d.setMonth(d.getMonth()+addMonths); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}` }
function fmtCurrency(v){ return (Number(v)||0).toLocaleString(undefined,{style:'currency',currency:'USD',maximumFractionDigits:0}) }

const advancedOpen = ref(false)
onMounted(() => {
  watch(open, v => {
    if (!v) return
    setTimeout(() => document.querySelector('.title-input')?.focus(), 50)
  }, { immediate: true })
})
</script>

<style scoped>
/* (same styles as before) */
.overlay{position:fixed;inset:0;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;z-index:60}
.modal{width:min(940px,95vw);background:#1e2024;border:1px solid #2b2f36;border-radius:14px;box-shadow:0 30px 80px rgba(0,0,0,.45);color:#e9e9ee;display:flex;flex-direction:column;max-height:90vh}
.modal-header{padding:20px 24px 10px;border-bottom:1px solid #2b2f36}
.title-wrap{display:flex;align-items:center;gap:12px;margin-bottom:10px}
.avatar{width:44px;height:44px;border-radius:999px;background:#2b2f36;display:flex;align-items:center;justify-content:center}
.plan-name{display:flex;align-items:center;gap:8px}
.title-input{background:#2b2f36;border:1px solid #3a3f47;border-radius:10px;padding:10px 12px;color:#fff;min-width:260px}
.gear{background:transparent;border:0;color:#bfc6d6;cursor:pointer}
.progress{height:8px;background:#23262b;border-radius:6px;overflow:hidden}
.bar{height:100%;background:#626ae3;width:0;transition:width .25s ease}
.step-chip{margin-top:10px;display:inline-block;background:#2a2f3b;border-radius:18px;padding:6px 12px;font-size:.78rem;letter-spacing:.06em;color:#c9d0e3}
.modal-body{padding:22px 24px;overflow:auto}
.modal-footer{display:flex;align-items:center;gap:12px;padding:16px 24px;border-top:1px solid #2b2f36}
.spacer{flex:1}
.section{display:flex;flex-direction:column;gap:14px}
.h2{font-size:1.15rem;font-weight:700;margin:4px 0}
.muted{opacity:.8;line-height:1.5}
.intro-grid{display:flex;align-items:center;justify-content:space-between;margin-top:12px}
.toggle{display:flex;align-items:center;gap:8px}
.link{background:transparent;border:0;color:#7f8cff;cursor:pointer}
.list{display:flex;flex-direction:column;gap:10px}
.milestone{display:flex;align-items:center;justify-content:space-between;background:#23262b;border:1px solid #323743;border-radius:12px;padding:12px}
.milestone-left{display:flex;align-items:center;gap:10px}
.milestone .icon{font-size:20px}
.mlabel{font-weight:600}
.mright{display:flex;align-items:center;gap:10px}
.metric{display:flex;flex:1;align-items:center;justify-content:space-between;gap:16px}
.metric-label{opacity:.85}
.metric-inputs{display:flex;gap:10px;align-items:center}
.field{display:flex;flex-direction:column;gap:6px}
.lbl{font-size:.85rem;opacity:.85}
.input{background:#2b2f36;border:1px solid #3a3f47;border-radius:10px;padding:10px 12px;color:#e9e9ee;width:100%}
.affix{position:relative}
.suffix{position:absolute;right:10px;top:50%;transform:translateY(-50%);opacity:.75}
.tabs{display:flex;gap:10px;margin-bottom:6px}
.tab{background:#262a31;border:1px solid #343a45;color:#cfd6e6;border-radius:999px;padding:8px 14px;cursor:pointer}
.tab.active{background:#626ae3;border-color:#626ae3;color:#fff}
.grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.rows{display:flex;flex-direction:column;gap:8px;margin-top:10px}
.row{display:grid;grid-template-columns:repeat(3,1fr) 120px;gap:8px;align-items:center;background:#23262b;border:1px solid #323743;border-radius:10px;padding:10px}
.total-line{display:flex;align-items:center;justify-content:space-between;margin-top:10px;background:#23262b;border:1px solid #323743;border-radius:10px;padding:10px}
.mono{font-variant-numeric:tabular-nums}
.btn{background:#2c3038;border:1px solid #3a3f47;color:#e9e9ee;border-radius:10px;padding:10px 14px;cursor:pointer}
.btn:hover{background:#343945}
.btn.primary{background:#5860de;border-color:#5860de}
.btn.primary:hover{background:#626ae3}
.btn.confirm{background:#3c865e;border-color:#3c865e}
.btn.confirm:hover{background:#45a070}
.btn.ghost{background:transparent;border-color:#3a3f47}
.fade-enter-active,.fade-leave-active{transition:opacity .2s ease}
.fade-enter-from,.fade-leave-to{opacity:0}
</style>
