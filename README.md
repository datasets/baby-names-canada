In 1991 more than 5,000 Canadian girls were named Jessica. In 2025 only 66 were, and Charlotte needed just 1,502 babies to become the most common girls' name. Noah led the boys with 2,190. This dataset counts how many girls and boys were given each first name in Canada every year since 1991, for every name given to at least five of them.

## What stands out

- **Parents spread their choices far wider.** In 1991 one baby in six on the list had a top-ten name. In 2025 it was about one in 13.
- **Charlotte won in 2025 with the smallest count of any number one in this data.** Its 1,502 babies ended nine years in a row at the top for Olivia. Charlotte itself slipped from 1,532 in 2024, and had been given to more girls every year from 2015 to 2021 without coming first.
- **Counted together, Sophia and Sofia would be number one for girls.** The two spellings had 2,131 babies in 2025, some 600 more than Charlotte.
- **Theodore came from almost nowhere.** It went to 61 boys in 1991 and 1,629 in 2025, second only to Noah as names are spelled. (Six common spellings of Muhammad, added together, come to 1,648.)
- **Noah has been the top boys' name since 2021.** Before it, Liam led for nine years, from 2012 to 2020.

## Data

- `data/by-year.csv`: one row for each year and sex. The top name (`top_name`) and how many babies got it (`top_name_count`), the percentage of listed babies with a top-ten name (`top_ten_share_percent`), how many different names are listed (`names_listed`) and how many babies they cover (`babies_listed`).
- `data/latest-top-ten.csv`: the ten most common girls' and boys' names in the latest year, with the number of babies (`count`) and the number ten years before (`count_ten_years_earlier`).
- `data/number-one-names.csv`: every name that has ever been number one since 1991, with its number of babies (`count`) and its `rank` in every year.
- `data/names.csv`: the full list. Year, sex at birth, `rank`, name, number of babies (`count`), and that number as a percentage of all listed babies of that sex (`share_of_listed_percent`). A name used for both girls and boys has a row for each.

The source's own file has a row for every name in every year, five in six of them blank. We leave the blank ones out: if a name has no row for a year, it was given to fewer than five babies of that sex, or to none. The source does not say which.

## Caveats

- **Not every baby is here.** Names given to fewer than five babies in a year, single letters and missing names are left out. The list covers roughly nine in ten births in the early 1990s and five in six in 2025 (our estimate, from Statistics Canada's [count of births](https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=1710001601)). By the same source, births fell by 7 to 8% from 1991 to 2025. Percentages are of the babies listed, so a name's share of all births is lower.
- **1994 is short.** The list has 308,000 babies that year, against 354,000 in 1993 and 342,000 in 1995, though births hardly changed. The source does not explain it. Use the percentages, not the counts, to compare 1994 with other years.
- **Small counts are partly guesswork.** Quebec's list hides any count from 1 to 4. Statistics Canada puts in a random number from 1 to 4 and adds it to the count from the other provinces and territories.
- **Quebec is counted differently.** Its names come from Retraite Québec, which lists children eligible for family benefits, not from birth records.
- **Spellings are separate names, and accents are gone.** Sophia and Sofia are two names; Zoé and Zoe are one. The source prints names in capitals; we put them in ordinary case, so McKenzie appears as Mckenzie.
- **Some entries are not names.** "Baby" and "Unnamed" (and, rarely, "Infant", "Twin" or "Male") appear where the child had probably not been named yet. "Baby" has about 12,400 entries over all the years.
- **The latest year is preliminary,** and earlier years are sometimes revised.

## Source and licence

Statistics Canada, [First names at birth by sex at birth, selected indicators](https://www150.statcan.gc.ca/t1/tbl1/en/tv.action?pid=1710014701), table 17-10-0147, built from the Canadian Vital Statistics birth database and Retraite Québec's [list of baby names](https://www.donneesquebec.ca/recherche/showcase/banque-de-prenoms) (in French).

The [Statistics Canada Open Licence](https://www.statcan.gc.ca/en/terms-conditions/open-licence) lets anyone use, publish and sell the data, provided they reproduce it accurately, name the source, do not suggest that Statistics Canada endorses them, and do not try to identify anyone by linking it with other data, or present it as information about identifiable people. Beyond the notice below, Statistics Canada's name, logos and web addresses and the government's official symbols may not be put on copies of the data, or on products made from it, without written permission. It asks for this notice:

> Adapted from Statistics Canada, First names at birth by sex at birth, selected indicators (table 17-10-0147), 23 September 2026. This does not constitute an endorsement by Statistics Canada of this product.

## Upkeep

Checked and updated monthly by a scheduled job. New figures come once a year, in late September. The job stops, and leaves the published data alone, if the new file is incomplete or its counts, ranks and percentages do not agree.
