import type { Config } from 'tailwindcss';
export default { content: ['./src/**/*.{ts,tsx}'], theme: { extend: { colors: { chili: '#E86F24', spice: '#8B3E13', turmeric: '#E5A92A', cream: '#FFFBF5', surface: '#FFF5E8', espresso: '#361E10', herb: '#4B6E36' }, fontFamily: { display: ['Georgia', 'serif'], sans: ['Arial', 'sans-serif'] } } }, plugins: [] } satisfies Config;
