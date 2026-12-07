# items.csv

## description
This file contains information about items in the folder

## structure
`mainMedia`-the main media file of the item be it image or video, if youtube the video id only from embeded share
`header`-Item Title
`description`-detailed description in the HTML format
`otherImagesFolder`-aditional images for each item. label 1,2,3 ... .jpg
`mediaType`-If main file is image or `video`
`format`-file format for video only
`customHtml`-(optional) path to a project-specific HTML page to display inside the modal instead of the standard layout

`galleries.json` is generated from the project's `content` folder. Run `npm run generate:galleries` after adding or removing gallery images.
