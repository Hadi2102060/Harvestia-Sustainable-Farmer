export interface WeatherPatternQuestion {
  id: string
  scenario: string
  readings: Array<{ label: string; value: string }>
  question: string
  options: string[]
  answer: string
  explanation: string
}

export const WEATHER_PATTERN_QUESTIONS: WeatherPatternQuestion[] = [
  {
    id: 'heavy-rain',
    scenario: 'A mature crop is ready to harvest, and several days of heavy rain are forecast.',
    readings: [
      { label: 'Rain forecast', value: '85 mm / 5 days' },
      { label: 'Crop stage', value: 'Mature' },
    ],
    question: 'What is the most useful first step?',
    options: [
      'Check field drainage and harvest mature crops when conditions allow',
      'Apply extra fertilizer before the rain',
      'Assume every part of the farm will receive the same rainfall',
      'Ignore the forecast until the field is flooded',
    ],
    answer: 'Check field drainage and harvest mature crops when conditions allow',
    explanation: 'Heavy rain can delay field access and increase waterlogging risk. Local field conditions and crop maturity help guide practical preparation.',
  },
  {
    id: 'hot-dry-week',
    scenario: 'A hot, dry week is expected while a crop is flowering.',
    readings: [
      { label: 'Daytime high', value: '36°C' },
      { label: 'Rain forecast', value: '0 mm / 7 days' },
    ],
    question: 'If irrigation is available, which approach generally reduces avoidable water loss?',
    options: [
      'Water near the root zone during cooler hours and check soil moisture',
      'Water leaves at midday so droplets cool the crop',
      'Flood the field without checking its soil or drainage',
      'Wait until plants are severely wilted before checking them',
    ],
    answer: 'Water near the root zone during cooler hours and check soil moisture',
    explanation: 'Checking soil moisture and applying water near roots during cooler hours can reduce evaporation. Crop, soil, and local irrigation advice still matter.',
  },
  {
    id: 'frost-warning',
    scenario: 'A frost warning is issued for a low-lying field with a frost-sensitive crop.',
    readings: [
      { label: 'Overnight low', value: '1°C' },
      { label: 'Advisory', value: 'Frost possible' },
    ],
    question: 'What should the grower do first?',
    options: [
      'Check a trusted local forecast and prepare an appropriate crop-protection plan',
      'Assume the whole farm will have the same temperature',
      'Apply a pesticide because cold weather attracts insects',
      'Remove all crop cover before the coldest hours',
    ],
    answer: 'Check a trusted local forecast and prepare an appropriate crop-protection plan',
    explanation: 'Frost risk varies with terrain, crop stage, and local conditions. Confirm the warning and use crop-specific local guidance before acting.',
  },
  {
    id: 'uneven-rain',
    scenario: 'One gauge shows little rain, but a nearby field received a heavy shower.',
    readings: [
      { label: 'North field gauge', value: '2 mm' },
      { label: 'South field gauge', value: '24 mm' },
    ],
    question: 'How should this information guide the next decision?',
    options: [
      'Check each field’s soil moisture instead of assuming rainfall was uniform',
      'Use the highest reading for every field',
      'Use the lowest reading for every field',
      'Stop recording rainfall because the readings differ',
    ],
    answer: 'Check each field’s soil moisture instead of assuming rainfall was uniform',
    explanation: 'Showers can be localized. Field-level observations and soil-moisture checks make rainfall records more useful for decisions.',
  },
  {
    id: 'humid-nights',
    scenario: 'Warm, humid nights are forecast for several days in a dense crop canopy.',
    readings: [
      { label: 'Night humidity', value: '92%' },
      { label: 'Night temperature', value: '22°C' },
    ],
    question: 'Which response supports early disease awareness?',
    options: [
      'Scout regularly and improve airflow where practical',
      'Assume disease is confirmed and spray immediately',
      'Stop inspecting because humidity readings are only forecasts',
      'Keep the canopy as dense as possible',
    ],
    answer: 'Scout regularly and improve airflow where practical',
    explanation: 'Warm, humid conditions can favor some crop diseases, but weather alone is not a diagnosis. Scouting helps confirm whether symptoms are present.',
  },
  {
    id: 'strong-winds',
    scenario: 'Strong winds are forecast during a planned crop-spraying operation.',
    readings: [
      { label: 'Wind speed', value: '35 km/h' },
      { label: 'Forecast', value: 'Gusty conditions' },
    ],
    question: 'What is the most responsible next step?',
    options: [
      'Check product-label and local guidance, and postpone if conditions are unsuitable',
      'Spray from a greater height so droplets travel farther',
      'Ignore wind because it does not affect spray drift',
      'Increase the application rate to compensate for drift',
    ],
    answer: 'Check product-label and local guidance, and postpone if conditions are unsuitable',
    explanation: 'Wind can carry spray away from its target. Always follow product labels and local rules, and avoid applying in unsuitable conditions.',
  },
]

export const WEATHER_PATTERN_POINTS_PER_CORRECT_ANSWER = 100
