export function InfoSections() {
  return (
    <div className="border-t border-neutral-200/80 dark:border-neutral-800 mt-16">
      <section id="how-it-works" className="max-w-4xl mx-auto px-4 sm:px-6 py-14">
        <h2 className="text-2xl font-bold tracking-tight text-neutral-950 dark:text-white mb-8">
          How It Works
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          <div className="p-5 rounded-2xl bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800">
            <span className="text-xs font-bold text-neutral-400">01</span>
            <h3 className="font-semibold text-neutral-950 dark:text-white mt-1 mb-2">
              Copy Instagram URL
            </h3>
            <p className="text-sm text-neutral-600 dark:text-neutral-400">
              Copy the link to any public Reel, Post, Carousel, Story, or Profile from Instagram.
            </p>
          </div>
          <div className="p-5 rounded-2xl bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800">
            <span className="text-xs font-bold text-neutral-400">02</span>
            <h3 className="font-semibold text-neutral-950 dark:text-white mt-1 mb-2">
              Paste &amp; Fetch
            </h3>
            <p className="text-sm text-neutral-600 dark:text-neutral-400">
              Paste the link into INSTAFLUX and click Fetch to retrieve the original available media.
            </p>
          </div>
          <div className="p-5 rounded-2xl bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800">
            <span className="text-xs font-bold text-neutral-400">03</span>
            <h3 className="font-semibold text-neutral-950 dark:text-white mt-1 mb-2">
              Preview &amp; Save
            </h3>
            <p className="text-sm text-neutral-600 dark:text-neutral-400">
              Preview the video or image and download it directly—or grab all carousel items as a ZIP.
            </p>
          </div>
        </div>
      </section>

      <section id="faq" className="max-w-4xl mx-auto px-4 sm:px-6 py-12 border-t border-neutral-200/80 dark:border-neutral-800">
        <h2 className="text-2xl font-bold tracking-tight text-neutral-950 dark:text-white mb-6">
          Frequently Asked Questions
        </h2>
        <div className="space-y-4">
          <div className="p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800">
            <h3 className="font-semibold text-neutral-950 dark:text-white mb-1">
              Do I need to log in to Instagram?
            </h3>
            <p className="text-sm text-neutral-600 dark:text-neutral-400">
              No. INSTAFLUX never asks for your Instagram password or login credentials. It only retrieves publicly accessible media.
            </p>
          </div>
          <div className="p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800">
            <h3 className="font-semibold text-neutral-950 dark:text-white mb-1">
              Can I download from private accounts?
            </h3>
            <p className="text-sm text-neutral-600 dark:text-neutral-400">
              No. INSTAFLUX respects account privacy and access controls and does not bypass private-account restrictions.
            </p>
          </div>
          <div className="p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800">
            <h3 className="font-semibold text-neutral-950 dark:text-white mb-1">
              How do Carousel downloads work?
            </h3>
            <p className="text-sm text-neutral-600 dark:text-neutral-400">
              When you paste a carousel post URL, INSTAFLUX displays every image and video in a grid so you can download them individually or all at once in a ZIP archive.
            </p>
          </div>
        </div>
      </section>

      <section id="privacy" className="max-w-4xl mx-auto px-4 sm:px-6 py-12 border-t border-neutral-200/80 dark:border-neutral-800">
        <h2 className="text-2xl font-bold tracking-tight text-neutral-950 dark:text-white mb-3">
          Privacy Policy
        </h2>
        <p className="text-sm text-neutral-600 dark:text-neutral-400 leading-relaxed">
          INSTAFLUX does not store your downloaded media on our servers. Temporary download tokens expire automatically after 15 minutes, and your recent download history is stored locally in your browser so you can clear it anytime.
        </p>
      </section>
    </div>
  );
}
