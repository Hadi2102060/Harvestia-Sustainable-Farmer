export interface PestDetectiveCase {
  id: string
  crop: string
  cropEmoji: string
  pattern: 'rings' | 'aphids' | 'whorl' | 'powder' | 'stippling' | 'hopperburn'
  clues: string[]
  options: string[]
  answer: string
  explanation: string
  response: string
}

export const PEST_DETECTIVE_CASES: PestDetectiveCase[] = [
  {
    id: 'tomato-rings',
    crop: 'Tomato',
    cropEmoji: '🍅',
    pattern: 'rings',
    clues: ['Older, lower leaves show brown spots with concentric rings.', 'A yellow halo appears around some spots.'],
    options: ['Early blight', 'Bacterial wilt', 'Aphids', 'Powdery mildew'],
    answer: 'Early blight',
    explanation: 'Target-like rings on older tomato leaves are a common early-blight clue. Other leaf diseases can look similar, so check how the symptoms develop.',
    response: 'Remove badly affected leaves, keep foliage as dry as practical, and rotate crops. Confirm the cause locally before using any treatment.',
  },
  {
    id: 'bean-aphids',
    crop: 'Bean',
    cropEmoji: '🫘',
    pattern: 'aphids',
    clues: ['Small, soft-bodied insects cluster on tender shoots and leaf undersides.', 'New leaves curl and feel sticky from honeydew.'],
    options: ['Aphids', 'Spider mites', 'Leaf miner', 'Powdery mildew'],
    answer: 'Aphids',
    explanation: 'Clusters of small insects plus sticky honeydew and curled new growth are typical aphid signs. Lady beetles and lacewings may be present as natural predators.',
    response: 'Inspect the undersides of leaves and preserve beneficial insects. If considering a product, follow local guidance and its label.',
  },
  {
    id: 'maize-whorl',
    crop: 'Maize',
    cropEmoji: '🌽',
    pattern: 'whorl',
    clues: ['Young leaves have ragged holes as they unfold.', 'Fresh, sawdust-like frass is visible deep in the whorl.'],
    options: ['Fall armyworm', 'Aphids', 'Rust disease', 'Nitrogen deficiency'],
    answer: 'Fall armyworm',
    explanation: 'Ragged feeding damage and fresh frass in the maize whorl are clues often associated with fall armyworm larvae.',
    response: 'Scout several plants across the field and check the whorl carefully. Use locally recommended integrated pest management rather than treating from one symptom alone.',
  },
  {
    id: 'cucumber-powder',
    crop: 'Cucumber',
    cropEmoji: '🥒',
    pattern: 'powder',
    clues: ['White, powdery patches spread across the leaf surface.', 'The patches are not holes or insect clusters.'],
    options: ['Powdery mildew', 'Spider mites', 'Bacterial wilt', 'Aphids'],
    answer: 'Powdery mildew',
    explanation: 'White powder-like growth on leaves is a common powdery-mildew clue. Check nearby plants and monitor whether the patches spread.',
    response: 'Improve airflow where possible and remove severely affected material safely. Choose resistant varieties and local advice for future prevention.',
  },
  {
    id: 'bean-stippling',
    crop: 'Bean',
    cropEmoji: '🌱',
    pattern: 'stippling',
    clues: ['Leaves develop many tiny pale speckles rather than large spots.', 'Fine webbing may appear on the underside during hot, dry conditions.'],
    options: ['Spider mites', 'Aphids', 'Early blight', 'Leaf miner'],
    answer: 'Spider mites',
    explanation: 'Fine stippling and delicate webbing can indicate spider mites. A hand lens helps distinguish them from other small insects.',
    response: 'Inspect leaf undersides and monitor nearby plants. Reduce plant stress where practical and use locally approved guidance before treatment.',
  },
  {
    id: 'rice-hopperburn',
    crop: 'Rice',
    cropEmoji: '🌾',
    pattern: 'hopperburn',
    clues: ['Yellowing patches begin near the base of rice plants.', 'Small insects jump away when the plant base is disturbed.'],
    options: ['Brown planthopper', 'Rice blast', 'Leaf folder', 'Iron deficiency'],
    answer: 'Brown planthopper',
    explanation: 'Planthoppers feed near the plant base; heavy feeding can cause yellow-to-brown “hopperburn” patches. Verify insects before deciding on control.',
    response: 'Check the base of multiple plants and avoid unnecessary broad-spectrum sprays that can harm natural enemies. Follow local extension guidance.',
  },
]

export const PEST_DETECTIVE_POINTS_PER_CORRECT_ANSWER = 100
