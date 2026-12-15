import { createRoot } from 'react-dom/client'
import './index.css'
import './i18n'

// Early diagnostics
// Starting bootstrap

// Global color consistency enforcer - runs before React mounts
(() => {
  const root = document.documentElement;
  root.setAttribute('data-color-consistency', 'enforced');
})();

// In dev, aggressively unregister any service workers that might be intercepting
// module requests and causing dynamic import failures.
if (import.meta.env.DEV && 'serviceWorker' in navigator) {
	navigator.serviceWorker.getRegistrations()
		.then((regs) => {
			if (regs.length) {
				console.warn('[main] Unregistering stale service workers in dev:', regs.length);
			}
			regs.forEach((reg) => reg.unregister().catch(() => {}));
		})
		.catch((e) => console.warn('[main] serviceWorker.getRegistrations() failed', e));
}

// Global error visibility (in case React never mounts)
window.addEventListener('error', (e) => {
	console.error('[global error]', e.error || e.message);
});
window.addEventListener('unhandledrejection', (e) => {
	console.error('[global unhandledrejection]', e.reason);
});

const rootEl = document.getElementById('root');
if (!rootEl) {
	console.error('[main] #root element not found');
} else {
	const assetReloadParam = '__asset_reload';
	const showChunkRecovery = () => {
		rootEl.replaceChildren();
		const panel = document.createElement('main');
		panel.className = 'mx-auto grid min-h-screen max-w-2xl place-content-center gap-4 p-6 text-center';
		const heading = document.createElement('h1');
		heading.className = 'text-2xl font-bold';
		heading.textContent = 'A new Harvestia update is available';
		const message = document.createElement('p');
		message.className = 'text-muted-foreground';
		message.textContent = 'The page could not load one of its updated files. Reload to get the current version.';
		const button = document.createElement('button');
		button.className = 'mx-auto rounded-md bg-primary px-5 py-2.5 font-medium text-primary-foreground';
		button.textContent = 'Reload Harvestia';
		button.addEventListener('click', () => {
			const url = new URL(window.location.href);
			url.searchParams.delete(assetReloadParam);
			window.location.replace(url.href);
		});
		panel.append(heading, message, button);
		rootEl.append(panel);
	};

	window.addEventListener('vite:preloadError', (event) => {
		event.preventDefault();
		const url = new URL(window.location.href);
		if (url.searchParams.has(assetReloadParam)) {
			showChunkRecovery();
			return;
		}

		url.searchParams.set(assetReloadParam, Date.now().toString());
		void (async () => {
			if ('serviceWorker' in navigator) {
				const registrations = await navigator.serviceWorker.getRegistrations().catch(() => []);
				await Promise.allSettled(registrations.map((registration) => registration.unregister()));
			}
			if ('caches' in window) {
				const cacheNames = await caches.keys().catch(() => []);
				await Promise.allSettled(cacheNames.filter((name) => name.startsWith('harvestia-offline-')).map((name) => caches.delete(name)));
			}
			window.location.replace(url.href);
		})();
	});

	(async () => {
		try {
			const { default: App } = await import('./App.tsx');
			createRoot(rootEl).render(<App />);
			window.setTimeout(() => {
				const url = new URL(window.location.href);
				if (url.searchParams.has(assetReloadParam)) {
					url.searchParams.delete(assetReloadParam);
					history.replaceState(null, '', url.href);
				}
			}, 60_000);
			if ('serviceWorker' in navigator && import.meta.env.PROD) {
				window.addEventListener('load', () => {
					navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }).then((registration) => registration.update()).catch((err) => {
						console.warn('[SW] registration failed:', err);
					});
				});
			}
			// React root mounted
		} catch (e) {
			console.error('[main] App import/render failed', e);
			const container = document.createElement('div');
			container.style.padding = '16px';
			container.style.fontFamily = 'monospace';
			container.style.color = 'red';
			container.innerText = `App failed to start.\n${(e as Error).message}\nCheck environment variables (VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY) and build errors in console.`;
			rootEl.appendChild(container);
		}
	})();
}
