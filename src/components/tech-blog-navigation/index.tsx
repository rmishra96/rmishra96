import { TECH_BLOG_CATEGORIES } from "../../constants/tech-blog";

const TechBlogNavigation = ({ blogUrl }: { blogUrl: string }) => (
  <nav
    aria-label="Tech blog topics"
    className="card bg-base-200 shadow-xl border border-base-300"
  >
    <div className="card-body p-6">
      <h2 className="text-lg font-bold text-base-content">Tech Blog</h2>
      <a className="btn btn-primary btn-sm mt-2" href={blogUrl}>
        View Blog
      </a>
      <ul className="menu menu-sm p-0 mt-2 gap-1">
        {TECH_BLOG_CATEGORIES.map((category) => (
          <li key={category.id}>
            <a
              href={`${blogUrl}#category-${category.id}`}
              className="text-base-content"
            >
              {category.name}
            </a>
          </li>
        ))}
      </ul>
    </div>
  </nav>
);

export default TechBlogNavigation;
