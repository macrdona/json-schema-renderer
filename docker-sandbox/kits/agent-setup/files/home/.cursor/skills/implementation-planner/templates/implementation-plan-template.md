# Implementation Plan: <short description>

## ModifiedFile.ext

File: `path/to/ModifiedFile.ext`
Lines: 42-58

```diff
 unchanged context line
-old line
+new line
```

## AnotherFile.ext

File: `path/to/AnotherFile.ext`
Lines: 10-12, 90-104

```diff
-old line
+new line
```

## NewFile.ext

File: `path/to/NewFile.ext`
Lines: new file

- <One-line purpose, and any existing helper or pattern it should reuse.>
- <Key behavior or constraint.>

```ext
// Only the important snippet: signature, key branch, shape of the class.
```

## BigRefactoredFile.ext

File: `path/to/BigRefactoredFile.ext`
Lines: 20-310 (expansive)

- <What changes, in a line or two.>
- <Caller or consumer that breaks, only if one does.>

```ext
// Only the important snippet.
```
