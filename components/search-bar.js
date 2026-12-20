export function SearchBar() {
  return (
    <form className="search-bar" action="/search" method="get" role="search">
      <label>
        Search
        <input name="q" type="search" placeholder="Project, epic, requirement, test, sprint" />
      </label>
      <button type="submit">Search</button>
    </form>
  );
}
