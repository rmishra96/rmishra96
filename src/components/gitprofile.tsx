import { useCallback, useEffect, useMemo, useState } from 'react';
import { isAxiosError } from 'axios';
import { formatDistance } from 'date-fns';
import {
  CustomError,
  GENERIC_ERROR,
  INVALID_CONFIG_ERROR,
  INVALID_GITHUB_USERNAME_ERROR,
  setTooManyRequestError,
} from '../constants/errors';
import { LOCAL_STORAGE_KEY_NAME } from '../constants';
import { getInitialTheme, getSanitizedConfig, resolveTheme, setupHotjar } from '../utils';
import { SanitizedConfig } from '../interfaces/sanitized-config';
import ErrorPage from './error-page';
import { DEFAULT_THEMES } from '../constants/default-themes';
import ThemeChanger from './theme-changer';
import { BG_COLOR } from '../constants';
import AvatarCard from './avatar-card';
import { Profile } from '../interfaces/profile';
import DetailsCard from './details-card';
import SkillCard from './skill-card';
import ExperienceCard from './experience-card';
import EducationCard from './education-card';
import CertificationCard from './certification-card';
import { GithubProject } from '../interfaces/github-project';
import {
  getGithubRateLimitRetryAt,
  githubGet,
  isGithubRateLimitError,
} from '../services/github-api';
import GithubProjectCard from './github-project-card';
import GithubContributionsCard from './github-contributions-card';
import ExternalProjectCard from './external-project-card';
import BlogCard from './blog-card';
import Footer from './footer';
import PublicationCard from './publication-card';
import TechBlogNavigation from './tech-blog-navigation';

type GithubRepoApiItem = {
  name: string;
  html_url: string;
  created_at: string;
  description: string | null;
  stargazers_count: number;
  forks_count: number;
  language: string | null;
  fork: boolean;
  updated_at: string;
};

type GithubUserApiResponse = {
  avatar_url: string;
  name: string | null;
  bio: string | null;
  location: string | null;
  company: string | null;
  public_repos: number;
};

const toGithubProject = (repo: GithubRepoApiItem): GithubProject => ({
  name: repo.name,
  html_url: repo.html_url,
  created_at: repo.created_at,
  description: repo.description || '',
  stargazers_count: String(repo.stargazers_count),
  forks_count: String(repo.forks_count),
  language: repo.language || '',
});

const sortGithubRepos = (
  repos: GithubRepoApiItem[],
  sortBy: string,
): GithubRepoApiItem[] => {
  return [...repos].sort((a, b) => {
    switch (sortBy) {
      case 'forks':
        return b.forks_count - a.forks_count;
      case 'updated':
        return (
          new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
        );
      case 'stars':
      default:
        return b.stargazers_count - a.stargazers_count;
    }
  });
};

/**
 * Renders the GitProfile component.
 *
 * @param {Object} config - the configuration object
 * @return {JSX.Element} the rendered GitProfile component
 */
const GitProfile = ({
  config,
  blogUrl,
}: {
  config: any;
  blogUrl: string;
}) => {
  const [sanitizedConfig] = useState<SanitizedConfig | Record<string, never>>(
    () => getSanitizedConfig(config),
  );
  const [theme, setTheme] = useState<string>(() => {
    const sanitized = getSanitizedConfig(config);

    if (Object.keys(sanitized).length === 0) {
      return DEFAULT_THEMES[0];
    }

    return getInitialTheme(sanitized.themeConfig);
  });
  const [error, setError] = useState<CustomError | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [githubProjects, setGithubProjects] = useState<GithubProject[]>([]);
  const repositoryLanguages = useMemo(() => {
    const languageCounts = new Map<string, number>();

    githubProjects.forEach(({ language }) => {
      if (language) {
        languageCounts.set(language, (languageCounts.get(language) || 0) + 1);
      }
    });

    return [...languageCounts.entries()]
      .sort(
        ([languageA, countA], [languageB, countB]) =>
          countB - countA || languageA.localeCompare(languageB),
      );
  }, [githubProjects]);

  const getGithubProjectsFromReposApi = useCallback(async (): Promise<GithubProject[]> => {
    const repos: GithubRepoApiItem[] = [];
    let page = 1;

    while (true) {
      const url = `https://api.github.com/users/${sanitizedConfig.github.username}/repos?per_page=100&page=${page}`;
      const repoResponse = await githubGet<GithubRepoApiItem[]>(url);

      repos.push(...repoResponse);
      if (repoResponse.length < 100) {
        break;
      }

      page += 1;
    }

    let filteredRepos = repos;

    if (sanitizedConfig.projects.github.automatic.exclude.forks) {
      filteredRepos = filteredRepos.filter((repo) => !repo.fork);
    }

    const excludedProjects =
      sanitizedConfig.projects.github.automatic.exclude.projects;
    if (excludedProjects.length > 0) {
      filteredRepos = filteredRepos.filter(
        (repo) =>
          !excludedProjects.includes(
            `${sanitizedConfig.github.username}/${repo.name}`,
          ),
      );
    }

    return sortGithubRepos(
      filteredRepos,
      sanitizedConfig.projects.github.automatic.sortBy,
    ).map(toGithubProject);
  }, [
    sanitizedConfig.github.username,
    sanitizedConfig.projects.github.automatic.exclude.forks,
    sanitizedConfig.projects.github.automatic.exclude.projects,
    sanitizedConfig.projects.github.automatic.sortBy,
  ]);

  const getGithubProjects = useCallback(
    async (publicRepoCount: number): Promise<GithubProject[]> => {
      if (sanitizedConfig.projects.github.mode === 'automatic') {
        if (publicRepoCount === 0) {
          return [];
        }

        return getGithubProjectsFromReposApi();
      } else {
        if (sanitizedConfig.projects.github.manual.projects.length === 0) {
          return [];
        }
        const repos = sanitizedConfig.projects.github.manual.projects
          .map((project) => `+repo:${project}`)
          .join('');

        const url = `https://api.github.com/search/repositories?q=${repos}+fork:true&type=Repositories`;

        const repoResponse = await githubGet<{
          items: GithubRepoApiItem[];
        }>(url);

        return repoResponse.items.map(toGithubProject);
      }
    },
    [
      sanitizedConfig.github.username,
      sanitizedConfig.projects.github.mode,
      sanitizedConfig.projects.github.manual.projects,
      getGithubProjectsFromReposApi,
    ],
  );

  const loadData = useCallback(async () => {
    try {
      setLoading(true);

      const data = await githubGet<GithubUserApiResponse>(
        `https://api.github.com/users/${sanitizedConfig.github.username}`,
      );

      setProfile({
        avatar: data.avatar_url,
        name: data.name || ' ',
        bio: data.bio || '',
        location: data.location || '',
        company: data.company || '',
      });

      if (!sanitizedConfig.projects.github.display) {
        return;
      }

      setGithubProjects(await getGithubProjects(data.public_repos));
    } catch (error) {
      handleError(error);
    } finally {
      setLoading(false);
    }
  }, [
    sanitizedConfig.github.username,
    sanitizedConfig.projects.github.display,
    getGithubProjects,
  ]);

  useEffect(() => {
    if (Object.keys(sanitizedConfig).length === 0) {
      setError(INVALID_CONFIG_ERROR);
    } else {
      setError(null);
      setTheme(getInitialTheme(sanitizedConfig.themeConfig));
      setupHotjar(sanitizedConfig.hotjar);
      loadData();
    }
  }, [sanitizedConfig, loadData]);

  useEffect(() => {
    theme && document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    if (
      Object.keys(sanitizedConfig).length === 0 ||
      sanitizedConfig.themeConfig.disableSwitch ||
      !sanitizedConfig.themeConfig.respectPrefersColorScheme
    ) {
      return;
    }

    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const syncSystemTheme = () => {
      if (localStorage.getItem(LOCAL_STORAGE_KEY_NAME)) {
        return;
      }

      const nextTheme = resolveTheme(sanitizedConfig.themeConfig, null);
      setTheme(nextTheme);
      document.documentElement.setAttribute('data-theme', nextTheme);
    };

    media.addEventListener('change', syncSystemTheme);
    return () => media.removeEventListener('change', syncSystemTheme);
  }, [sanitizedConfig]);

  const handleError = (error: unknown): void => {
    console.error('Error:', error);

    if (isGithubRateLimitError(error)) {
      const retryAt = getGithubRateLimitRetryAt();
      const retryTime =
        retryAt === null
          ? undefined
          : formatDistance(retryAt, new Date(), { addSuffix: true });
      setError(setTooManyRequestError(retryTime));
      return;
    }

    if (isAxiosError(error) && error.response?.status === 404) {
      setError(INVALID_GITHUB_USERNAME_ERROR);
      return;
    }

    setError(GENERIC_ERROR);
  };

  const skills = sanitizedConfig.projects.github.display
    ? [
        ...repositoryLanguages.map(
          ([language, count]) =>
            `${language} (${count} ${count === 1 ? 'repo' : 'repos'})`,
        ),
        ...sanitizedConfig.skills.filter(
          (skill) =>
            !repositoryLanguages.some(
              ([language]) =>
                language.toLowerCase() === skill.toLowerCase(),
            ),
        ),
      ]
    : sanitizedConfig.skills;

  return (
    <div className="fade-in h-screen">
      {error ? (
        <ErrorPage
          status={error.status}
          title={error.title}
          subTitle={error.subTitle}
        />
      ) : (
        <>
          <div className={`p-4 lg:p-10 min-h-full ${BG_COLOR}`}>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 rounded-box">
              <div className="col-span-1">
                <div className="grid grid-cols-1 gap-6">
                  {!sanitizedConfig.themeConfig.disableSwitch && (
                    <ThemeChanger
                      theme={theme}
                      setTheme={setTheme}
                      loading={loading}
                      themeConfig={sanitizedConfig.themeConfig}
                    />
                  )}
                  <AvatarCard
                    profile={profile}
                    loading={loading}
                    avatarRing={sanitizedConfig.themeConfig.displayAvatarRing}
                    resumeFileUrl={sanitizedConfig.resume.fileUrl}
                  />
                  <DetailsCard
                    profile={profile}
                    loading={loading}
                    github={sanitizedConfig.github}
                    social={sanitizedConfig.social}
                  />
                  <TechBlogNavigation blogUrl={blogUrl} />
                  {(loading && sanitizedConfig.projects.github.display) ||
                  skills.length !== 0 ? (
                    <SkillCard
                      loading={loading}
                      skills={skills}
                    />
                  ) : null}
                  {sanitizedConfig.experiences.length !== 0 && (
                    <ExperienceCard
                      loading={loading}
                      experiences={sanitizedConfig.experiences}
                    />
                  )}
                  {sanitizedConfig.certifications.length !== 0 && (
                    <CertificationCard
                      loading={loading}
                      certifications={sanitizedConfig.certifications}
                    />
                  )}
                  {sanitizedConfig.educations.length !== 0 && (
                    <EducationCard
                      loading={loading}
                      educations={sanitizedConfig.educations}
                    />
                  )}
                </div>
              </div>
              <div className="lg:col-span-2 col-span-1">
                <div className="grid grid-cols-1 gap-6">
                  {sanitizedConfig.projects.github.display && (
                    <GithubProjectCard
                      header={sanitizedConfig.projects.github.header}
                      limit={sanitizedConfig.projects.github.automatic.limit}
                      githubProjects={githubProjects}
                      loading={loading}
                      googleAnalyticsId={sanitizedConfig.googleAnalytics.id}
                    />
                  )}
                  <GithubContributionsCard
                    username={sanitizedConfig.github.username}
                  />
                  {sanitizedConfig.publications.length !== 0 && (
                    <PublicationCard
                      loading={loading}
                      publications={sanitizedConfig.publications}
                    />
                  )}
                  {sanitizedConfig.projects.external.projects.length !== 0 && (
                    <ExternalProjectCard
                      loading={loading}
                      header={sanitizedConfig.projects.external.header}
                      externalProjects={
                        sanitizedConfig.projects.external.projects
                      }
                      googleAnalyticId={sanitizedConfig.googleAnalytics.id}
                    />
                  )}
                  {sanitizedConfig.blog.display && (
                    <BlogCard
                      loading={loading}
                      googleAnalyticsId={sanitizedConfig.googleAnalytics.id}
                      blog={sanitizedConfig.blog}
                    />
                  )}
                </div>
              </div>
            </div>
          </div>
          {sanitizedConfig.footer && (
            <footer
              className={`p-4 footer ${BG_COLOR} text-base-content footer-center`}
            >
              <div className="card card-sm bg-base-100 shadow-sm">
                <Footer content={sanitizedConfig.footer} loading={loading} />
              </div>
            </footer>
          )}
        </>
      )}
    </div>
  );
};

export default GitProfile;
