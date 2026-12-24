#! /usr/bin/env bash
rm -f _index.md
export HEADER=$(cat index-header.md)

echo "$HEADER" > _index.md

# Redirect only known posts so asset paths stay intact.
: > public/_redirects

current_year="-"
for name in $(find articles -type f -exec basename {} \; | sort -ur | sed 's/\.md//'); do
  year=$(echo $name | sed -E 's/([0-9]{4})-([0-9]{2})-([0-9]{2})-(.*)/\1/')
  month=$(echo $name | sed -E 's/([0-9]{4})-([0-9]{2})-([0-9]{2})-(.*)/\2/')
  day=$(echo $name | sed -E 's/([0-9]{4})-([0-9]{2})-([0-9]{2})-(.*)/\3/')
  title=$(echo $name | sed -E 's/([0-9]{4})-([0-9]{2})-([0-9]{2})-(.*)/\4/')
  nice_title=${title//-/ }
  label=$(date -d "$year-$month-$day" '+%b %d')
  if [ $year != $current_year ]; then
    echo -e "\n## $year\n" >> _index.md
  fi
  current_year=$year
  echo "- [<time datetime=\"$year-$month-$day\">$label</time> ${nice_title^}](/$year/$month/$day/$title)" >> _index.md
  for prefix in "" /blog; do
    legacy="$prefix/$year/$month/$day/$title"
    printf '%s /blog/%s 301\n' "$legacy" "$name" "$legacy/" "$name" >> public/_redirects
  done

done

pandoc --from markdown+smart+yaml_metadata_block+auto_identifiers "_index.md" \
  -o "public/blog/index.html" \
  --template templates/article.html \
  -V navigation="$(cat navigation.html)" \
  -V footer="$(cat footer.html)"\
  -V year="$(date +%Y)"

# cp _index.md generatedindex.md
rm -f _index.md
