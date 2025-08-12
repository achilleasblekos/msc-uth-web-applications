(
  SELECT 
      u.username AS username,
      'group' AS source1,
      g.groupName AS groupName,
      p.permID AS myPermID,
      p.permName AS permName
  FROM 
      users u
      INNER JOIN user_has_group ug ON u.username = ug.username
      INNER JOIN group_has_permission gp ON ug.groupID = gp.groupID
      INNER JOIN permissions p ON gp.permID = p.permID
      INNER JOIN `groups` g ON ug.groupID = g.groupID
  WHERE 
      u.username = 'john'
)
UNION
(
  SELECT 
      u.username AS username,
      'direct' AS source1,
      NULL AS groupName,
      p.permID AS myPermID,
      p.permName AS permName
  FROM 
      users u
      INNER JOIN user_has_permission up ON u.username = up.username
      INNER JOIN permissions p ON up.permID = p.permID
  WHERE 
      u.username = 'john'
)
ORDER BY myPermID;