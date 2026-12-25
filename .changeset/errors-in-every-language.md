---
'@bieberkit/admin-core': minor
'@bieberkit/admin-antd': minor
---

A conflict and a refusal speak the language of the person (UI-05, UI-18). The refusals that a person meets have a text in English, Vietnamese and Chinese: a value that is used already, a thing that is not allowed, values that are not valid, a record that someone else changed, and a problem of the server. Another code keeps the text of the server. The box of a conflict shows no id of a user, and its time is in the zone of the browser and not in UTC. A filter that is refused says why in the language of the person, with the name of the field.

`@bieberkit/admin-core` exports `errorText`, `codeText` and `filterFault`, which gives a key of the messages where `filterProblem` gives an English sentence. The sentences of `filterProblem` are new ones.
