import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  // Względne ścieżki – zbudowaną aplikację można wrzucić do dowolnego katalogu na serwerze.
  base: './',
  plugins: [react()],
});
