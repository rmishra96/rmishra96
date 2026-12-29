const GithubContributionsCard = ({ username }: { username: string }) => {
  const profileUrl = `https://github.com/${encodeURIComponent(username)}?tab=overview`;

  return (
    <section
      className="card border border-base-300 bg-base-200 shadow-xl"
      aria-labelledby="github-contributions-title"
    >
      <div className="card-body flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3
            id="github-contributions-title"
            className="text-lg font-bold text-base-content"
          >
            GitHub contributions
          </h3>
          <p className="mt-1 text-sm text-base-content/70">
            View your commit activity and contribution graph on GitHub.
          </p>
        </div>
        <a
          className="btn btn-primary"
          href={profileUrl}
          target="_blank"
          rel="noopener noreferrer"
        >
          View contribution graph
        </a>
      </div>
    </section>
  );
};

export default GithubContributionsCard;
